BEGIN;

CREATE TABLE patient_treatments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id INTEGER NOT NULL
        REFERENCES patients(id) ON DELETE RESTRICT,
    dentist_id INTEGER NOT NULL
        REFERENCES dentists(id) ON DELETE RESTRICT,
    treatment_id INTEGER NOT NULL
        REFERENCES treatments(id) ON DELETE RESTRICT,
    treatment_name_snapshot VARCHAR(150) NOT NULL,
    performed_on DATE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    notes TEXT,
    idempotency_key UUID NOT NULL,
    request_hash CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT patient_treatments_positive_quantity CHECK (quantity > 0),
    CONSTRAINT patient_treatments_idempotency_unique UNIQUE (dentist_id, idempotency_key)
);

CREATE INDEX idx_patient_treatments_patient_dentist_date
    ON patient_treatments(patient_id, dentist_id, performed_on DESC, id DESC);

COMMIT;
