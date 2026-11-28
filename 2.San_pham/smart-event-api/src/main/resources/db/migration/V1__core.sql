-- Core schema: users/audit, events, program, attendees, ticketing, check-in.
-- Ids are varchar(64) (seed-style ids). Enums are stored as the FE lower-case code with a CHECK.
-- Columns referencing staff / vendor / sponsor have no FK yet: those tables arrive in a later migration.

CREATE TABLE app_user (
    id          VARCHAR(64)  PRIMARY KEY,
    name        VARCHAR(255) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    role        VARCHAR(16)  NOT NULL CHECK (role IN ('admin', 'organizer', 'staff', 'attendee', 'sponsor', 'vendor')),
    avatar_url  VARCHAR(1024),
    vendor_id   VARCHAR(64),
    sponsor_id  VARCHAR(64),
    staff_id    VARCHAR(64),
    attendee_id VARCHAR(64)
);
CREATE INDEX idx_app_user_role ON app_user (role);
CREATE INDEX idx_app_user_email ON app_user (email);

CREATE TABLE audit_log (
    id      VARCHAR(64)   PRIMARY KEY,
    user_id VARCHAR(64)   NOT NULL REFERENCES app_user (id),
    action  VARCHAR(255)  NOT NULL,
    target  VARCHAR(1024) NOT NULL,
    at      TIMESTAMPTZ   NOT NULL
);
CREATE INDEX idx_audit_log_user_at ON audit_log (user_id, at DESC);
CREATE INDEX idx_audit_log_at ON audit_log (at DESC);

CREATE TABLE event (
    id         VARCHAR(64)  PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    slug       VARCHAR(255) NOT NULL,
    venue      VARCHAR(255) NOT NULL,
    start_at   TIMESTAMPTZ  NOT NULL,
    end_at     TIMESTAMPTZ  NOT NULL,
    status     VARCHAR(16)  NOT NULL CHECK (status IN ('draft', 'published', 'ongoing', 'ended')),
    capacity   INTEGER      NOT NULL CHECK (capacity >= 0),
    cover_url  VARCHAR(1024)
);
CREATE INDEX idx_event_status ON event (status);
CREATE INDEX idx_event_slug ON event (slug);

CREATE TABLE milestone (
    id       VARCHAR(64)  PRIMARY KEY,
    event_id VARCHAR(64)  NOT NULL REFERENCES event (id),
    title    VARCHAR(255) NOT NULL,
    due_at   TIMESTAMPTZ  NOT NULL,
    done     BOOLEAN      NOT NULL
);
CREATE INDEX idx_milestone_event ON milestone (event_id);

CREATE TABLE plan_task (
    id                VARCHAR(64)  PRIMARY KEY,
    event_id          VARCHAR(64)  NOT NULL REFERENCES event (id),
    title             VARCHAR(255) NOT NULL,
    assignee_staff_id VARCHAR(64),
    status            VARCHAR(16)  NOT NULL CHECK (status IN ('todo', 'doing', 'review', 'done')),
    start_at          TIMESTAMPTZ  NOT NULL,
    due_at            TIMESTAMPTZ  NOT NULL,
    priority          VARCHAR(16)  NOT NULL CHECK (priority IN ('low', 'medium', 'high'))
);
CREATE INDEX idx_plan_task_event ON plan_task (event_id);
CREATE INDEX idx_plan_task_assignee ON plan_task (assignee_staff_id);
CREATE INDEX idx_plan_task_status ON plan_task (status);

CREATE TABLE room (
    id       VARCHAR(64)  PRIMARY KEY,
    event_id VARCHAR(64)  NOT NULL REFERENCES event (id),
    name     VARCHAR(255) NOT NULL,
    capacity INTEGER      NOT NULL CHECK (capacity >= 0)
);
CREATE INDEX idx_room_event ON room (event_id);

CREATE TABLE speaker (
    id      VARCHAR(64)  PRIMARY KEY,
    name    VARCHAR(255) NOT NULL,
    title   VARCHAR(255) NOT NULL,
    company VARCHAR(255) NOT NULL
);

CREATE TABLE session (
    id       VARCHAR(64)  PRIMARY KEY,
    event_id VARCHAR(64)  NOT NULL REFERENCES event (id),
    room_id  VARCHAR(64)  NOT NULL REFERENCES room (id),
    title    VARCHAR(255) NOT NULL,
    track    VARCHAR(255) NOT NULL,
    start_at TIMESTAMPTZ  NOT NULL,
    end_at   TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_session_event_start ON session (event_id, start_at);
CREATE INDEX idx_session_room ON session (room_id);

CREATE TABLE session_speaker (
    session_id VARCHAR(64) NOT NULL REFERENCES session (id) ON DELETE CASCADE,
    position   INTEGER     NOT NULL,
    speaker_id VARCHAR(64) NOT NULL REFERENCES speaker (id),
    PRIMARY KEY (session_id, position)
);
CREATE INDEX idx_session_speaker_speaker ON session_speaker (speaker_id);

CREATE TABLE attendee (
    id         VARCHAR(64)  PRIMARY KEY,
    event_id   VARCHAR(64)  NOT NULL REFERENCES event (id),
    full_name  VARCHAR(255) NOT NULL,
    email      VARCHAR(255) NOT NULL,
    phone      VARCHAR(64)  NOT NULL,
    company    VARCHAR(255),
    segment    VARCHAR(16)  NOT NULL CHECK (segment IN ('standard', 'vip', 'student', 'press')),
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_attendee_event_segment ON attendee (event_id, segment);
CREATE INDEX idx_attendee_event_email ON attendee (event_id, email);

CREATE TABLE attendee_interest (
    attendee_id VARCHAR(64)  NOT NULL REFERENCES attendee (id) ON DELETE CASCADE,
    position    INTEGER      NOT NULL,
    interest    VARCHAR(255) NOT NULL,
    PRIMARY KEY (attendee_id, position)
);

CREATE TABLE attendee_schedule (
    attendee_id VARCHAR(64) NOT NULL REFERENCES attendee (id) ON DELETE CASCADE,
    position    INTEGER     NOT NULL,
    session_id  VARCHAR(64) NOT NULL REFERENCES session (id),
    PRIMARY KEY (attendee_id, position)
);
CREATE INDEX idx_attendee_schedule_session ON attendee_schedule (session_id);

CREATE TABLE ticket_type (
    id          VARCHAR(64)  PRIMARY KEY,
    event_id    VARCHAR(64)  NOT NULL REFERENCES event (id),
    name        VARCHAR(255) NOT NULL,
    price       BIGINT       NOT NULL CHECK (price >= 0),
    quota       INTEGER      NOT NULL CHECK (quota >= 0),
    sold        INTEGER      NOT NULL CHECK (sold >= 0),
    sales_start TIMESTAMPTZ  NOT NULL,
    sales_end   TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_ticket_type_event ON ticket_type (event_id);

CREATE TABLE discount_code (
    id          VARCHAR(64)      PRIMARY KEY,
    event_id    VARCHAR(64)      NOT NULL REFERENCES event (id),
    code        VARCHAR(64)      NOT NULL,
    percent     DOUBLE PRECISION NOT NULL CHECK (percent >= 0 AND percent <= 100),
    usage_limit INTEGER          NOT NULL CHECK (usage_limit >= 0),
    used        INTEGER          NOT NULL CHECK (used >= 0),
    CONSTRAINT uq_discount_code_event_code UNIQUE (event_id, code)
);

CREATE TABLE purchase_order (
    id            VARCHAR(64) PRIMARY KEY,
    event_id      VARCHAR(64) NOT NULL REFERENCES event (id),
    attendee_id   VARCHAR(64) NOT NULL REFERENCES attendee (id),
    discount_code VARCHAR(64),
    total         BIGINT      NOT NULL CHECK (total >= 0),
    status        VARCHAR(16) NOT NULL CHECK (status IN ('paid', 'pending', 'refunded')),
    created_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_purchase_order_event ON purchase_order (event_id);
CREATE INDEX idx_purchase_order_attendee ON purchase_order (attendee_id);

CREATE TABLE order_item (
    order_id       VARCHAR(64) NOT NULL REFERENCES purchase_order (id) ON DELETE CASCADE,
    position       INTEGER     NOT NULL,
    ticket_type_id VARCHAR(64) NOT NULL REFERENCES ticket_type (id),
    qty            INTEGER     NOT NULL CHECK (qty > 0),
    unit_price     BIGINT      NOT NULL CHECK (unit_price >= 0),
    PRIMARY KEY (order_id, position)
);
CREATE INDEX idx_order_item_ticket_type ON order_item (ticket_type_id);

CREATE TABLE ticket (
    id             VARCHAR(64) PRIMARY KEY,
    code           VARCHAR(64) NOT NULL,
    event_id       VARCHAR(64) NOT NULL REFERENCES event (id),
    ticket_type_id VARCHAR(64) NOT NULL REFERENCES ticket_type (id),
    attendee_id    VARCHAR(64) NOT NULL REFERENCES attendee (id),
    order_id       VARCHAR(64) NOT NULL REFERENCES purchase_order (id),
    status         VARCHAR(16) NOT NULL CHECK (status IN ('valid', 'used', 'cancelled')),
    nfc_uid        VARCHAR(64),
    CONSTRAINT uq_ticket_code UNIQUE (code)
);
CREATE INDEX idx_ticket_event_status ON ticket (event_id, status);
CREATE INDEX idx_ticket_attendee ON ticket (attendee_id);
CREATE INDEX idx_ticket_order ON ticket (order_id);
CREATE INDEX idx_ticket_type ON ticket (ticket_type_id);
CREATE UNIQUE INDEX uq_ticket_nfc_uid ON ticket (nfc_uid) WHERE nfc_uid IS NOT NULL;

CREATE TABLE check_in (
    id        VARCHAR(64) PRIMARY KEY,
    ticket_id VARCHAR(64) NOT NULL REFERENCES ticket (id),
    event_id  VARCHAR(64) NOT NULL REFERENCES event (id),
    method    VARCHAR(16) NOT NULL CHECK (method IN ('qr', 'nfc', 'manual')),
    gate      VARCHAR(64) NOT NULL,
    staff_id  VARCHAR(64) NOT NULL,
    at        TIMESTAMPTZ NOT NULL,
    CONSTRAINT uq_check_in_ticket UNIQUE (ticket_id)
);
CREATE INDEX idx_check_in_event_at ON check_in (event_id, at);
CREATE INDEX idx_check_in_staff ON check_in (staff_id);
