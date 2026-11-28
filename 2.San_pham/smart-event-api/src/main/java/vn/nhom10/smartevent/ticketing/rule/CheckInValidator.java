package vn.nhom10.smartevent.ticketing.rule;

import java.util.Optional;
import vn.nhom10.smartevent.ticketing.TicketStatus;

/** Pure check-in rules ported from the FE {@code checkin.ts}. */
public final class CheckInValidator {

    private CheckInValidator() {}

    /**
     * Validates a scanned/typed ticket code. Order: empty, not found, wrong event, cancelled, already used.
     *
     * @param code raw code; the caller looks the ticket up on the trimmed, case-insensitive code
     * @param eventId event being checked in
     * @param ticket the ticket found for the code, empty when none
     * @return validation result
     */
    public static CheckInResult validate(String code, String eventId, Optional<TicketView> ticket) {
        if (code == null || code.trim().isEmpty()) {
            return new CheckInResult(false, CheckInReason.EMPTY, null);
        }
        if (ticket.isEmpty()) {
            return new CheckInResult(false, CheckInReason.NOT_FOUND, null);
        }
        final TicketView found = ticket.get();
        if (!found.eventId().equals(eventId)) {
            return new CheckInResult(false, CheckInReason.WRONG_EVENT, found);
        }
        if (found.status() == TicketStatus.CANCELLED) {
            return new CheckInResult(false, CheckInReason.CANCELLED, found);
        }
        if (found.status() == TicketStatus.USED) {
            return new CheckInResult(false, CheckInReason.ALREADY_USED, found);
        }
        return new CheckInResult(true, null, found);
    }

    /**
     * Checked-in share of all tickets in percent, unrounded.
     *
     * @param checkedIn tickets already checked in
     * @param total all tickets
     * @return percentage, {@code 0} when there are no tickets
     */
    public static double checkInRate(long checkedIn, long total) {
        return total == 0 ? 0d : (double) checkedIn / total * 100;
    }
}
