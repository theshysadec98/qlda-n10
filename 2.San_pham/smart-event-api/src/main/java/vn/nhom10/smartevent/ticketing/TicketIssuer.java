package vn.nhom10.smartevent.ticketing;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.id.IdGenerator;

/**
 * Issues the tickets of a paid order with codes continuing the event's sequence, the way the FE mock
 * {@code orders.ts} does: the prefix comes from the event's existing {@code <prefix>-NNNN} codes ({@code VTS} when
 * it has none) and the next number is the highest {@code <prefix>-NNNN} of all events plus one.
 *
 * <p>Collision-safe: a transaction-scoped advisory lock per prefix serializes allocation until the buying
 * transaction commits, so two purchases of different ticket types (which do not share a row lock) never compute the
 * same number; the unique index on {@code ticket.code} remains the last line of defence.
 */
@Component
public class TicketIssuer {

    private final TicketRepository tickets;
    private final IdGenerator ids;

    /**
     * Creates the issuer.
     *
     * @param tickets ticket repository
     * @param ids id generator
     */
    public TicketIssuer(TicketRepository tickets, IdGenerator ids) {
        this.tickets = tickets;
        this.ids = ids;
    }

    /**
     * Tickets to issue for one order line.
     *
     * @param ticketTypeId ticket type
     * @param qty number of tickets (positive)
     */
    public record Line(String ticketTypeId, int qty) {}

    /**
     * Allocates codes and stores {@code valid} tickets, line by line in order. Must run inside the buying
     * transaction (the code lock lasts until it ends).
     *
     * @param eventId event of the order
     * @param attendeeId owner
     * @param orderId order the tickets belong to (already persisted in the same transaction)
     * @param lines order lines
     * @return the stored tickets in line order
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public List<Ticket> issue(String eventId, String attendeeId, String orderId, List<Line> lines) {
        final String prefix = tickets.findCodePrefix(eventId).orElse(Constants.TicketCodes.DEFAULT_PREFIX);
        tickets.lockCodeSequence(Constants.TicketCodes.LOCK_NAMESPACE + prefix);
        int sequence = tickets.findMaxCodeSequence(prefix);
        final List<Ticket> issued = new ArrayList<>();
        for (Line line : lines) {
            for (int i = 0; i < line.qty(); i++) {
                sequence++;
                issued.add(new Ticket(
                        ids.next(Constants.IdPrefixes.TICKET),
                        code(prefix, sequence),
                        eventId,
                        line.ticketTypeId(),
                        attendeeId,
                        orderId,
                        TicketStatus.VALID,
                        null));
            }
        }
        return tickets.saveAll(issued);
    }

    private static String code(String prefix, int sequence) {
        return prefix
                + Constants.TicketCodes.SEPARATOR
                + String.format(Locale.ROOT, Constants.TicketCodes.SEQUENCE_FORMAT, sequence);
    }
}
