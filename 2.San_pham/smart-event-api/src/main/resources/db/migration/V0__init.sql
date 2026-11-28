-- Key/value store for application state (e.g. the anchor date of the loaded demo seed).
CREATE TABLE system_state (
    key   VARCHAR(64)  PRIMARY KEY,
    value VARCHAR(255) NOT NULL
);
