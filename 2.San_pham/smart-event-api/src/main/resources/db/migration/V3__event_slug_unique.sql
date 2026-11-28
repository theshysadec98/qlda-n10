-- Event slugs are unique: EventService picks a free "<slug>-N"; the index turns a concurrent duplicate into 409.
DROP INDEX idx_event_slug;
CREATE UNIQUE INDEX uq_event_slug ON event (slug);
