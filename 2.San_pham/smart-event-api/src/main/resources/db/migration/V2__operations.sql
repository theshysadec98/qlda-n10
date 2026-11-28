-- Operations and partners: staff, floor plan / IoT, vendors, sponsors, budget, feedback.
-- Also adds the foreign keys V1 deferred (app_user, plan_task, check_in -> staff/vendor/sponsor/attendee).

CREATE TABLE staff (
    id           VARCHAR(64)  PRIMARY KEY,
    event_id     VARCHAR(64)  NOT NULL REFERENCES event (id),
    full_name    VARCHAR(255) NOT NULL,
    phone        VARCHAR(64)  NOT NULL,
    position     VARCHAR(16)  NOT NULL CHECK (position IN ('checkin', 'usher', 'tech', 'security', 'medic', 'coordinator')),
    is_volunteer BOOLEAN      NOT NULL
);
CREATE INDEX idx_staff_event ON staff (event_id);

CREATE TABLE zone (
    id       VARCHAR(64)      PRIMARY KEY,
    event_id VARCHAR(64)      NOT NULL REFERENCES event (id),
    name     VARCHAR(255)     NOT NULL,
    capacity INTEGER          NOT NULL CHECK (capacity >= 0),
    x        DOUBLE PRECISION NOT NULL CHECK (x >= 0 AND x <= 100),
    y        DOUBLE PRECISION NOT NULL CHECK (y >= 0 AND y <= 100),
    w        DOUBLE PRECISION NOT NULL CHECK (w >= 0 AND w <= 100),
    h        DOUBLE PRECISION NOT NULL CHECK (h >= 0 AND h <= 100)
);
CREATE INDEX idx_zone_event ON zone (event_id);

CREATE TABLE shift (
    id          VARCHAR(64) PRIMARY KEY,
    staff_id    VARCHAR(64) NOT NULL REFERENCES staff (id),
    zone_id     VARCHAR(64) NOT NULL REFERENCES zone (id),
    start_at    TIMESTAMPTZ NOT NULL,
    end_at      TIMESTAMPTZ NOT NULL CHECK (end_at > start_at),
    attended_at TIMESTAMPTZ
);
CREATE INDEX idx_shift_staff ON shift (staff_id);
CREATE INDEX idx_shift_zone ON shift (zone_id);

CREATE TABLE device (
    id        VARCHAR(64) PRIMARY KEY,
    event_id  VARCHAR(64) NOT NULL REFERENCES event (id),
    zone_id   VARCHAR(64) NOT NULL REFERENCES zone (id),
    kind      VARCHAR(16) NOT NULL CHECK (kind IN ('people_counter', 'temp_sensor', 'nfc_gate', 'beacon')),
    status    VARCHAR(16) NOT NULL CHECK (status IN ('online', 'offline', 'warning')),
    last_seen TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_device_event ON device (event_id);
CREATE INDEX idx_device_zone ON device (zone_id);

-- Rolling window per device (the app trims to the latest 60); zone_id is denormalised from the device.
CREATE TABLE reading (
    device_id   VARCHAR(64)      NOT NULL REFERENCES device (id) ON DELETE CASCADE,
    at          TIMESTAMPTZ      NOT NULL,
    zone_id     VARCHAR(64)      NOT NULL REFERENCES zone (id),
    people      INTEGER CHECK (people >= 0),
    temperature DOUBLE PRECISION,
    PRIMARY KEY (device_id, at)
);
CREATE INDEX idx_reading_zone_at ON reading (zone_id, at DESC);

CREATE TABLE vendor (
    id           VARCHAR(64)      PRIMARY KEY,
    name         VARCHAR(255)     NOT NULL,
    category     VARCHAR(16)      NOT NULL CHECK (category IN ('catering', 'av', 'decor', 'printing', 'logistics', 'security')),
    contact_name VARCHAR(255)     NOT NULL,
    phone        VARCHAR(64)      NOT NULL,
    rating       DOUBLE PRECISION NOT NULL CHECK (rating >= 0 AND rating <= 5)
);
CREATE INDEX idx_vendor_category ON vendor (category);

CREATE TABLE vendor_contract (
    id        VARCHAR(64)  PRIMARY KEY,
    event_id  VARCHAR(64)  NOT NULL REFERENCES event (id),
    vendor_id VARCHAR(64)  NOT NULL REFERENCES vendor (id),
    title     VARCHAR(255) NOT NULL,
    value     BIGINT       NOT NULL CHECK (value >= 0),
    paid      BIGINT       NOT NULL CHECK (paid >= 0),
    status    VARCHAR(16)  NOT NULL CHECK (status IN ('draft', 'signed', 'delivering', 'completed')),
    CONSTRAINT ck_vendor_contract_paid_le_value CHECK (paid <= value)
);
CREATE INDEX idx_vendor_contract_event ON vendor_contract (event_id);
CREATE INDEX idx_vendor_contract_vendor ON vendor_contract (vendor_id);

CREATE TABLE vendor_delivery (
    id           VARCHAR(64)  PRIMARY KEY,
    contract_id  VARCHAR(64)  NOT NULL REFERENCES vendor_contract (id),
    item         VARCHAR(255) NOT NULL,
    scheduled_at TIMESTAMPTZ  NOT NULL,
    status       VARCHAR(16)  NOT NULL CHECK (status IN ('scheduled', 'in_transit', 'delivered', 'installed'))
);
CREATE INDEX idx_vendor_delivery_contract ON vendor_delivery (contract_id, scheduled_at);

CREATE TABLE sponsor (
    id           VARCHAR(64)   PRIMARY KEY,
    name         VARCHAR(255)  NOT NULL,
    logo_url     VARCHAR(1024),
    contact_name VARCHAR(255)  NOT NULL
);

CREATE TABLE sponsorship (
    id         VARCHAR(64) PRIMARY KEY,
    event_id   VARCHAR(64) NOT NULL REFERENCES event (id),
    sponsor_id VARCHAR(64) NOT NULL REFERENCES sponsor (id),
    tier       VARCHAR(16) NOT NULL CHECK (tier IN ('diamond', 'gold', 'silver')),
    amount     BIGINT      NOT NULL CHECK (amount >= 0),
    stage      VARCHAR(16) NOT NULL CHECK (stage IN ('lead', 'negotiating', 'signed', 'paid'))
);
CREATE INDEX idx_sponsorship_event ON sponsorship (event_id);
CREATE INDEX idx_sponsorship_sponsor ON sponsorship (sponsor_id);

CREATE TABLE sponsor_benefit (
    id             VARCHAR(64)  PRIMARY KEY,
    sponsorship_id VARCHAR(64)  NOT NULL REFERENCES sponsorship (id),
    title          VARCHAR(255) NOT NULL,
    done           BOOLEAN      NOT NULL
);
CREATE INDEX idx_sponsor_benefit_sponsorship ON sponsor_benefit (sponsorship_id);

CREATE TABLE booth_visit (
    id          VARCHAR(64) PRIMARY KEY,
    sponsor_id  VARCHAR(64) NOT NULL REFERENCES sponsor (id),
    attendee_id VARCHAR(64) NOT NULL REFERENCES attendee (id),
    at          TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_booth_visit_sponsor_at ON booth_visit (sponsor_id, at);
CREATE INDEX idx_booth_visit_attendee ON booth_visit (attendee_id);

CREATE TABLE budget_item (
    id       VARCHAR(64)  PRIMARY KEY,
    event_id VARCHAR(64)  NOT NULL REFERENCES event (id),
    category VARCHAR(16)  NOT NULL CHECK (category IN
        ('venue', 'catering', 'av', 'marketing', 'staff', 'decor', 'iot', 'contingency')),
    name     VARCHAR(255) NOT NULL,
    planned  BIGINT       NOT NULL CHECK (planned >= 0),
    actual   BIGINT       NOT NULL CHECK (actual >= 0)
);
CREATE INDEX idx_budget_item_event ON budget_item (event_id);

CREATE TABLE income (
    id       VARCHAR(64)   PRIMARY KEY,
    event_id VARCHAR(64)   NOT NULL REFERENCES event (id),
    source   VARCHAR(16)   NOT NULL CHECK (source IN ('ticket', 'sponsor', 'other')),
    amount   BIGINT        NOT NULL CHECK (amount >= 0),
    note     VARCHAR(1024) NOT NULL
);
CREATE INDEX idx_income_event ON income (event_id);

CREATE TABLE feedback (
    id          VARCHAR(64)   PRIMARY KEY,
    event_id    VARCHAR(64)   NOT NULL REFERENCES event (id),
    attendee_id VARCHAR(64)   NOT NULL REFERENCES attendee (id),
    nps         INTEGER       NOT NULL CHECK (nps >= 0 AND nps <= 10),
    rating      INTEGER       NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment     VARCHAR(4000) NOT NULL,
    created_at  TIMESTAMPTZ   NOT NULL
);
CREATE INDEX idx_feedback_event ON feedback (event_id, created_at);
CREATE INDEX idx_feedback_attendee ON feedback (attendee_id);

CREATE TABLE feedback_session_rating (
    feedback_id VARCHAR(64) NOT NULL REFERENCES feedback (id) ON DELETE CASCADE,
    position    INTEGER     NOT NULL,
    session_id  VARCHAR(64) NOT NULL REFERENCES session (id),
    rating      INTEGER     NOT NULL CHECK (rating >= 1 AND rating <= 5),
    PRIMARY KEY (feedback_id, position)
);
CREATE INDEX idx_feedback_session_rating_session ON feedback_session_rating (session_id);

-- Foreign keys deferred by V1.
ALTER TABLE app_user
    ADD CONSTRAINT fk_app_user_vendor FOREIGN KEY (vendor_id) REFERENCES vendor (id),
    ADD CONSTRAINT fk_app_user_sponsor FOREIGN KEY (sponsor_id) REFERENCES sponsor (id),
    ADD CONSTRAINT fk_app_user_staff FOREIGN KEY (staff_id) REFERENCES staff (id),
    ADD CONSTRAINT fk_app_user_attendee FOREIGN KEY (attendee_id) REFERENCES attendee (id);
ALTER TABLE plan_task
    ADD CONSTRAINT fk_plan_task_assignee FOREIGN KEY (assignee_staff_id) REFERENCES staff (id);
ALTER TABLE check_in
    ADD CONSTRAINT fk_check_in_staff FOREIGN KEY (staff_id) REFERENCES staff (id);
