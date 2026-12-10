
BEGIN;

ALTER TABLE readings
    DROP CONSTRAINT readings_glucose_value_check,
    DROP COLUMN unit,
    DROP COLUMN measured_at,
    ALTER COLUMN glucose_value TYPE INTEGER,
    ADD COLUMN reading_date DATE NOT NULL,
    ADD COLUMN slot VARCHAR(30) NOT NULL,

    ADD CONSTRAINT readings_glucose_value_check
        CHECK (glucose_value BETWEEN 40 AND 600),

    ADD CONSTRAINT readings_slot_check
        CHECK (slot IN (
            'Morning (fasting)',
            'After breakfast',
            'After lunch',
            'After dinner'
        )),

    ADD CONSTRAINT unique_daily_slot
        UNIQUE (user_id, reading_date, slot);

COMMIT;
