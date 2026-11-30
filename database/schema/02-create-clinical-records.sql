-- ==========================================
-- DENTACARE CLINICAL RECORDS
-- Phase 1 schema migration
-- ==========================================

BEGIN;

-- Clinical records are owned by a dentist and may optionally be linked to an appointment.
CREATE TABLE clinical_records (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chain_id UUID NOT NULL,

    patient_id INTEGER NOT NULL
        REFERENCES patients(id)
        ON DELETE RESTRICT,

    dentist_id INTEGER NOT NULL
        REFERENCES dentists(id)
        ON DELETE RESTRICT,

    appointment_id INTEGER NULL
        REFERENCES appointments(id)
        ON DELETE RESTRICT,

    supersedes_record_id BIGINT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',

    diagnosis TEXT NULL,
    observations TEXT NULL,
    clinical_notes TEXT NULL,

    amendment_reason TEXT NULL,

    idempotency_key UUID NOT NULL,
    request_hash CHAR(64) NOT NULL,

    finalized_at TIMESTAMPTZ NULL,
    finalized_by_dentist_id INTEGER NULL
        REFERENCES dentists(id)
        ON DELETE RESTRICT,

    voided_at TIMESTAMPTZ NULL,
    voided_by_dentist_id INTEGER NULL
        REFERENCES dentists(id)
        ON DELETE RESTRICT,
    void_reason TEXT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_clinical_record_status
        CHECK (status IN ('DRAFT', 'FINALIZED', 'VOIDED')),

    CONSTRAINT meaningful_content_before_finalization
        CHECK (
            status <> 'FINALIZED'
            OR (
                NULLIF(BTRIM(COALESCE(diagnosis, '')), '') IS NOT NULL
                OR NULLIF(BTRIM(COALESCE(observations, '')), '') IS NOT NULL
                OR NULLIF(BTRIM(COALESCE(clinical_notes, '')), '') IS NOT NULL
            )
        ),

    CONSTRAINT finalized_metadata_consistency
        CHECK (
            (
                status IN ('DRAFT', 'VOIDED')
                AND finalized_at IS NULL
                AND finalized_by_dentist_id IS NULL
            )
            OR
            (
                status = 'FINALIZED'
                AND finalized_at IS NOT NULL
                AND finalized_by_dentist_id IS NOT NULL
                AND finalized_by_dentist_id = dentist_id
            )
        ),

    CONSTRAINT void_metadata_consistency
        CHECK (
            (
                status IN ('DRAFT', 'FINALIZED')
                AND voided_at IS NULL
                AND voided_by_dentist_id IS NULL
                AND void_reason IS NULL
            )
            OR
            (
                status = 'VOIDED'
                AND voided_at IS NOT NULL
                AND voided_by_dentist_id IS NOT NULL
                AND voided_by_dentist_id = dentist_id
                AND NULLIF(BTRIM(void_reason), '') IS NOT NULL
            )
        ),

    CONSTRAINT amendment_metadata_consistency
        CHECK (
            (
                supersedes_record_id IS NULL
                AND amendment_reason IS NULL
            )
            OR
            (
                supersedes_record_id IS NOT NULL
                AND NULLIF(BTRIM(amendment_reason), '') IS NOT NULL
            )
        ),

    CONSTRAINT unique_idempotent_clinical_create
        UNIQUE (dentist_id, idempotency_key),

    CONSTRAINT unique_record_identity
        UNIQUE (id, patient_id, dentist_id, chain_id)
);

ALTER TABLE clinical_records
ADD CONSTRAINT clinical_record_amendment_fk
FOREIGN KEY (
    supersedes_record_id,
    patient_id,
    dentist_id,
    chain_id
)
REFERENCES clinical_records (
    id,
    patient_id,
    dentist_id,
    chain_id
)
ON DELETE RESTRICT;

-- Performed treatments are separate from appointment_treatments.
CREATE TABLE clinical_record_treatments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    clinical_record_id BIGINT NOT NULL
        REFERENCES clinical_records(id)
        ON DELETE RESTRICT,

    treatment_id INTEGER NOT NULL
        REFERENCES treatments(id)
        ON DELETE RESTRICT,

    treatment_name_snapshot VARCHAR(150) NOT NULL,
    treatment_description_snapshot TEXT NULL,

    performed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    quantity INTEGER NOT NULL DEFAULT 1,
    notes TEXT NULL,
    outcome TEXT NULL,

    idempotency_key UUID NOT NULL,
    request_hash CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_treatment_quantity
        CHECK (quantity > 0),

    CONSTRAINT unique_idempotent_treatment_create
        UNIQUE (clinical_record_id, idempotency_key)
);

-- Clinical record indexes.
CREATE INDEX idx_clinical_records_patient_dentist_created
    ON clinical_records(patient_id, dentist_id, created_at ASC);

CREATE INDEX idx_clinical_records_chain_created
    ON clinical_records(chain_id, created_at ASC);

CREATE INDEX idx_clinical_records_appointment
    ON clinical_records(appointment_id);

CREATE INDEX idx_clinical_records_dentist_status
    ON clinical_records(dentist_id, status);

CREATE INDEX idx_clinical_records_supersedes
    ON clinical_records(supersedes_record_id);

CREATE UNIQUE INDEX uq_clinical_record_chain_root
    ON clinical_records(chain_id)
    WHERE supersedes_record_id IS NULL;

CREATE UNIQUE INDEX uq_active_chain_draft
    ON clinical_records(chain_id)
    WHERE status = 'DRAFT';

CREATE UNIQUE INDEX uq_active_amendment_parent
    ON clinical_records(supersedes_record_id)
    WHERE supersedes_record_id IS NOT NULL
      AND status IN ('DRAFT', 'FINALIZED');

CREATE INDEX idx_clinical_record_treatments_record_date
    ON clinical_record_treatments(clinical_record_id, performed_at DESC);

CREATE INDEX idx_clinical_record_treatments_treatment
    ON clinical_record_treatments(treatment_id);

-- Parent validation protects amendment ownership and finalized-parent rules.
CREATE OR REPLACE FUNCTION validate_clinical_record_parent()
RETURNS TRIGGER AS $$
DECLARE
    parent_patient_id INTEGER;
    parent_dentist_id INTEGER;
    parent_chain_id UUID;
    parent_status VARCHAR(20);
BEGIN
    IF NEW.supersedes_record_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT patient_id, dentist_id, chain_id, status
    INTO parent_patient_id, parent_dentist_id, parent_chain_id, parent_status
    FROM clinical_records
    WHERE id = NEW.supersedes_record_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Amendment parent clinical record was not found'
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    IF parent_status <> 'FINALIZED' THEN
        RAISE EXCEPTION
            'An amendment can only target a finalized clinical record'
            USING ERRCODE = 'check_violation';
    END IF;

    IF parent_patient_id <> NEW.patient_id
       OR parent_dentist_id <> NEW.dentist_id
       OR parent_chain_id <> NEW.chain_id THEN
        RAISE EXCEPTION
            'Amendment parent ownership or chain does not match'
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clinical_record_parent_validation_trigger
BEFORE INSERT ON clinical_records
FOR EACH ROW
EXECUTE FUNCTION validate_clinical_record_parent();

-- Maintain updated_at and enforce immutable clinical-record identity/audit rules.
CREATE OR REPLACE FUNCTION protect_clinical_record()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION
            'Clinical records cannot be deleted'
            USING ERRCODE = 'restrict_violation';
    END IF;

    IF OLD.id IS DISTINCT FROM NEW.id
       OR OLD.created_at IS DISTINCT FROM NEW.created_at
       OR OLD.patient_id IS DISTINCT FROM NEW.patient_id
       OR OLD.dentist_id IS DISTINCT FROM NEW.dentist_id
       OR OLD.appointment_id IS DISTINCT FROM NEW.appointment_id
       OR OLD.chain_id IS DISTINCT FROM NEW.chain_id
       OR OLD.supersedes_record_id IS DISTINCT FROM NEW.supersedes_record_id
       OR OLD.amendment_reason IS DISTINCT FROM NEW.amendment_reason
       OR OLD.idempotency_key IS DISTINCT FROM NEW.idempotency_key
       OR OLD.request_hash IS DISTINCT FROM NEW.request_hash THEN
        RAISE EXCEPTION
            'Clinical-record identity fields cannot be changed'
            USING ERRCODE = 'check_violation';
    END IF;

    IF OLD.status = 'FINALIZED' THEN
        RAISE EXCEPTION
            'Finalized clinical records are immutable'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    IF OLD.status = 'VOIDED' THEN
        RAISE EXCEPTION
            'Voided clinical records are immutable'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    IF OLD.status = 'DRAFT' AND NEW.status = 'DRAFT' THEN
        IF NEW.finalized_at IS NOT NULL
           OR NEW.finalized_by_dentist_id IS NOT NULL
           OR NEW.voided_at IS NOT NULL
           OR NEW.voided_by_dentist_id IS NOT NULL
           OR NEW.void_reason IS NOT NULL THEN
            RAISE EXCEPTION
                'Draft audit metadata is invalid'
                USING ERRCODE = 'check_violation';
        END IF;

        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END IF;

    IF OLD.status = 'DRAFT' AND NEW.status = 'FINALIZED' THEN
        IF NEW.finalized_at IS NULL
           OR NEW.finalized_by_dentist_id IS NULL
           OR NEW.finalized_by_dentist_id <> NEW.dentist_id THEN
            RAISE EXCEPTION
                'Finalization metadata is invalid'
                USING ERRCODE = 'check_violation';
        END IF;

        IF NEW.voided_at IS NOT NULL
           OR NEW.voided_by_dentist_id IS NOT NULL
           OR NEW.void_reason IS NOT NULL THEN
            RAISE EXCEPTION
                'Finalized records cannot contain void metadata'
                USING ERRCODE = 'check_violation';
        END IF;

        IF NULLIF(BTRIM(COALESCE(NEW.diagnosis, '')), '') IS NULL
           AND NULLIF(BTRIM(COALESCE(NEW.observations, '')), '') IS NULL
           AND NULLIF(BTRIM(COALESCE(NEW.clinical_notes, '')), '') IS NULL THEN
            RAISE EXCEPTION
                'Meaningful clinical content is required before finalization'
                USING ERRCODE = 'check_violation';
        END IF;

        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END IF;

    IF OLD.status = 'DRAFT' AND NEW.status = 'VOIDED' THEN
        IF NEW.voided_at IS NULL
           OR NEW.voided_by_dentist_id IS NULL
           OR NEW.voided_by_dentist_id <> NEW.dentist_id
           OR NULLIF(BTRIM(NEW.void_reason), '') IS NULL THEN
            RAISE EXCEPTION
                'Void metadata is invalid'
                USING ERRCODE = 'check_violation';
        END IF;

        IF NEW.finalized_at IS NOT NULL
           OR NEW.finalized_by_dentist_id IS NOT NULL THEN
            RAISE EXCEPTION
                'Voided records cannot contain finalization metadata'
                USING ERRCODE = 'check_violation';
        END IF;

        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
    END IF;

    RAISE EXCEPTION
        'Invalid clinical-record status transition'
        USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clinical_records_protection_trigger
BEFORE UPDATE OR DELETE ON clinical_records
FOR EACH ROW
EXECUTE FUNCTION protect_clinical_record();

-- Performed treatments are immutable and can only be inserted for draft records.
CREATE OR REPLACE FUNCTION protect_clinical_record_treatment()
RETURNS TRIGGER AS $$
DECLARE
    parent_status VARCHAR(20);
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT status
        INTO parent_status
        FROM clinical_records
        WHERE id = NEW.clinical_record_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Parent clinical record was not found'
                USING ERRCODE = 'foreign_key_violation';
        END IF;

        IF parent_status <> 'DRAFT' THEN
            RAISE EXCEPTION
                'Performed treatments can only be added to draft clinical records'
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;

        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        SELECT status
        INTO parent_status
        FROM clinical_records
        WHERE id = OLD.clinical_record_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Parent clinical record was not found'
                USING ERRCODE = 'foreign_key_violation';
        END IF;

        IF NEW.clinical_record_id IS DISTINCT FROM OLD.clinical_record_id THEN
            RAISE EXCEPTION
                'A treatment cannot be moved between clinical records'
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;

        IF NEW.treatment_id IS DISTINCT FROM OLD.treatment_id
           OR NEW.treatment_name_snapshot IS DISTINCT FROM OLD.treatment_name_snapshot
           OR NEW.treatment_description_snapshot IS DISTINCT FROM OLD.treatment_description_snapshot
           OR NEW.performed_at IS DISTINCT FROM OLD.performed_at
           OR NEW.quantity IS DISTINCT FROM OLD.quantity
           OR NEW.notes IS DISTINCT FROM OLD.notes
           OR NEW.outcome IS DISTINCT FROM OLD.outcome
           OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
           OR NEW.request_hash IS DISTINCT FROM OLD.request_hash THEN
            RAISE EXCEPTION
                'Performed-treatment data is immutable'
                USING ERRCODE = 'object_not_in_prerequisite_state';
        END IF;

        RAISE EXCEPTION
            'Performed-treatment rows cannot be updated'
            USING ERRCODE = 'object_not_in_prerequisite_state';
    END IF;

    IF TG_OP = 'DELETE' THEN
        SELECT status
        INTO parent_status
        FROM clinical_records
        WHERE id = OLD.clinical_record_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION
                'Parent clinical record was not found'
                USING ERRCODE = 'foreign_key_violation';
        END IF;

        RAISE EXCEPTION
            'Performed-treatment rows cannot be deleted'
            USING ERRCODE = 'restrict_violation';
    END IF;

    RAISE EXCEPTION
        'Unsupported performed-treatment operation'
        USING ERRCODE = 'feature_not_supported';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER clinical_record_treatments_protection_trigger
BEFORE INSERT OR UPDATE OR DELETE
ON clinical_record_treatments
FOR EACH ROW
EXECUTE FUNCTION protect_clinical_record_treatment();

COMMIT;
