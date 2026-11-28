-- Who recorded a check-in (the JWT user, never the request body). staff_id becomes optional: an organizer scan
-- without a real staff member keeps staff_id NULL; the API shows staffId = staff_id ?? checked_in_by.
ALTER TABLE check_in ADD COLUMN checked_in_by VARCHAR(64);

-- Backfill assumption: only demo-seed rows exist before V5 (the check-in API ships with this migration), so every
-- existing row has a real staff member. Backfill: the app user linked to the scanning staff member, otherwise the demo organizer.
UPDATE check_in c
SET checked_in_by = COALESCE(
        (SELECT u.id FROM app_user u WHERE u.staff_id = c.staff_id ORDER BY u.id LIMIT 1),
        'u-organizer');

ALTER TABLE check_in
    ALTER COLUMN checked_in_by SET NOT NULL,
    ALTER COLUMN staff_id DROP NOT NULL,
    ADD CONSTRAINT fk_check_in_checked_in_by FOREIGN KEY (checked_in_by) REFERENCES app_user (id);
CREATE INDEX idx_check_in_checked_in_by ON check_in (checked_in_by);
