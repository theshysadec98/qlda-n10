-- Insertion order of audit entries. The API lists newest first by time; entries with the same time (the clock has
-- millisecond resolution and tests use a fixed clock) are ordered by insertion order, newest insertion first.
-- Rows that already exist get their sequence in unspecified physical order (only demo-seed rows exist before V6).
ALTER TABLE audit_log ADD COLUMN seq BIGSERIAL;
CREATE INDEX idx_audit_log_at_seq ON audit_log (at DESC, seq DESC);
-- Superseded by the (at, seq) index above (same leading column and direction).
DROP INDEX idx_audit_log_at;
