
-- ==========================================
-- DENTACARE DATABASE SCHEMA
-- Version 1.0
-- ==========================================

-- 1. DENTISTS
CREATE TABLE dentists (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    keycloak_id VARCHAR(255) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(30),
    specialty VARCHAR(150),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. PATIENTS
CREATE TABLE patients (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    date_of_birth DATE,
    phone VARCHAR(30) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    medical_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. APPOINTMENTS
CREATE TABLE appointments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES patients(id),
    dentist_id INTEGER NOT NULL REFERENCES dentists(id),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'SCHEDULED',
    reason TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_appointment_time
        CHECK (end_time > start_time),

    CONSTRAINT valid_appointment_status
        CHECK (status IN (
            'SCHEDULED',
            'CONFIRMED',
            'COMPLETED',
            'CANCELLED',
            'NO_SHOW'
        ))
);

-- 4. TREATMENTS
CREATE TABLE treatments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    description TEXT,
    default_price NUMERIC(10, 2) NOT NULL,
    duration_minutes INTEGER,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_treatment_price
        CHECK (default_price >= 0),

    CONSTRAINT valid_treatment_duration
        CHECK (duration_minutes IS NULL OR duration_minutes > 0)
);

-- 5. APPOINTMENT TREATMENTS
CREATE TABLE appointment_treatments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id INTEGER NOT NULL
        REFERENCES appointments(id) ON DELETE CASCADE,
    treatment_id INTEGER NOT NULL
        REFERENCES treatments(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_treatment_quantity
        CHECK (quantity > 0),

    CONSTRAINT valid_appointment_treatment_price
        CHECK (unit_price >= 0),

    CONSTRAINT unique_appointment_treatment
        UNIQUE (appointment_id, treatment_id)
);

-- 6. PAYMENTS
CREATE TABLE payments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id INTEGER NOT NULL
        REFERENCES appointments(id),
    amount NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    payment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reference VARCHAR(150),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT valid_payment_amount
        CHECK (amount > 0),

    CONSTRAINT valid_payment_method
        CHECK (payment_method IN (
            'CASH',
            'CARD',
            'BANK_TRANSFER',
            'OTHER'
        )),

    CONSTRAINT valid_payment_status
        CHECK (status IN (
            'PENDING',
            'COMPLETED',
            'FAILED',
            'REFUNDED'
        ))
);

-- ==========================================
-- INDEXES
-- ==========================================

CREATE INDEX idx_appointments_patient
    ON appointments(patient_id);

CREATE INDEX idx_appointments_dentist
    ON appointments(dentist_id);

CREATE INDEX idx_appointments_start_time
    ON appointments(start_time);

CREATE INDEX idx_appointments_status
    ON appointments(status);

CREATE INDEX idx_appointment_treatments_appointment
    ON appointment_treatments(appointment_id);

CREATE INDEX idx_payments_appointment
    ON payments(appointment_id);

CREATE INDEX idx_payments_date
    ON payments(payment_date);
