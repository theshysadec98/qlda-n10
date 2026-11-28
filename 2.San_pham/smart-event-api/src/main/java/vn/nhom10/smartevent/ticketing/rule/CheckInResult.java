package vn.nhom10.smartevent.ticketing.rule;

/**
 * Outcome of a check-in validation.
 *
 * @param ok {@code true} when the ticket may be checked in
 * @param reason rejection reason, {@code null} when {@code ok}
 * @param ticket the matched ticket; {@code null} for {@code EMPTY} / {@code NOT_FOUND}
 */
public record CheckInResult(boolean ok, CheckInReason reason, TicketView ticket) {}
