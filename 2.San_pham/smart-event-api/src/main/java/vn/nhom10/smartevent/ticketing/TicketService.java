package vn.nhom10.smartevent.ticketing;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.ticketing.dto.DiscountCodeResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketTypeResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketingMapper;

/** Ticket, ticket type and discount code reads (FE {@code api.tickets}). */
@Service
@Transactional(readOnly = true)
public class TicketService {

    private final TicketRepository tickets;
    private final TicketTypeRepository ticketTypes;
    private final DiscountCodeRepository discountCodes;

    /**
     * Creates the service.
     *
     * @param tickets ticket repository
     * @param ticketTypes ticket type repository
     * @param discountCodes discount code repository
     */
    public TicketService(
            TicketRepository tickets, TicketTypeRepository ticketTypes, DiscountCodeRepository discountCodes) {
        this.tickets = tickets;
        this.ticketTypes = ticketTypes;
        this.discountCodes = discountCodes;
    }

    /**
     * Lists tickets (filters applied in SQL).
     *
     * @param eventId event filter, {@code null} for all
     * @param attendeeId attendee filter (forced to the caller's own id for attendees), {@code null} for all
     * @param status status filter, {@code null} for all
     * @return tickets ordered by code
     */
    public List<TicketResponse> list(
            @Nullable String eventId, @Nullable String attendeeId, @Nullable TicketStatus status) {
        return tickets.findRows(eventId, attendeeId, status).stream()
                .map(TicketingMapper::toResponse)
                .toList();
    }

    /**
     * Returns one ticket.
     *
     * @param id ticket id
     * @param scopeAttendeeId the caller's own attendee id when the caller is an attendee, otherwise {@code null}
     * @return the ticket
     * @throws ApiException 404 {@code "Không tìm thấy vé"} when unknown or another attendee's ticket
     */
    public TicketResponse get(String id, @Nullable String scopeAttendeeId) {
        return tickets.findById(id)
                .filter(ticket -> scopeAttendeeId == null || scopeAttendeeId.equals(ticket.getAttendeeId()))
                .map(TicketingMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.TICKET));
    }

    /**
     * Lists ticket types.
     *
     * @param eventId event filter, {@code null} for all
     * @return ticket types ordered by price, then id
     */
    public List<TicketTypeResponse> ticketTypes(@Nullable String eventId) {
        return ticketTypes.findRows(eventId).stream()
                .map(TicketingMapper::toResponse)
                .toList();
    }

    /**
     * Lists discount codes.
     *
     * @param eventId event filter, {@code null} for all
     * @return codes ordered by code, then id
     */
    public List<DiscountCodeResponse> discountCodes(@Nullable String eventId) {
        return discountCodes.findRows(eventId).stream()
                .map(TicketingMapper::toResponse)
                .toList();
    }
}
