package vn.nhom10.smartevent.ticketing.rule;

import vn.nhom10.smartevent.ticketing.TicketStatus;

/**
 * Lightweight ticket projection used by the check-in rule.
 *
 * @param id ticket id
 * @param code printed ticket code
 * @param eventId event the ticket belongs to
 * @param status lifecycle status
 */
public record TicketView(String id, String code, String eventId, TicketStatus status) {}
