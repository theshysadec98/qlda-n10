-- Check-in matches ticket codes case-insensitively (FE validateCheckIn): index lower(code) for the locking lookup,
-- unique so a code can never match two tickets.
CREATE UNIQUE INDEX uq_ticket_lower_code ON ticket (lower(code));
