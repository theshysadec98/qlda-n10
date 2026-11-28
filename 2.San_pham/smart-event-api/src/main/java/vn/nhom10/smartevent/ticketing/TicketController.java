package vn.nhom10.smartevent.ticketing;

import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.ticketing.dto.DiscountCodeResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketTypeResponse;

/**
 * {@code /tickets}, {@code /ticket-types}, {@code /discount-codes}. Attendees only ever see their own tickets: the
 * {@code attendeeId} filter is replaced by the caller's id, and another attendee's ticket is a 404.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class TicketController {

    private final TicketService ticketService;

    /**
     * Creates the controller.
     *
     * @param ticketService ticket service
     */
    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    /**
     * {@code GET /tickets?eventId=&attendeeId=&status=}.
     *
     * @param eventId optional event filter
     * @param attendeeId optional attendee filter (ignored for attendees: always their own)
     * @param status optional status code filter
     * @param user caller
     * @return tickets ordered by code
     */
    @GetMapping("/tickets")
    @PreAuthorize(Policies.TICKETS_READ)
    public List<TicketResponse> list(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String attendeeId,
            @RequestParam(required = false) TicketStatus status,
            CurrentUser user) {
        return ticketService.list(eventId, Scope.attendeeId(user, attendeeId), status);
    }

    /**
     * {@code GET /tickets/{id}}.
     *
     * @param id ticket id
     * @param user caller
     * @return the ticket; 404 when unknown or (for an attendee) not its own
     */
    @GetMapping("/tickets/{id}")
    @PreAuthorize(Policies.TICKETS_READ)
    public TicketResponse get(@PathVariable String id, CurrentUser user) {
        return ticketService.get(id, Scope.attendeeId(user, null));
    }

    /**
     * {@code GET /ticket-types?eventId=}.
     *
     * @param eventId optional event filter
     * @return ticket types
     */
    @GetMapping("/ticket-types")
    @PreAuthorize(Policies.TICKETS_READ)
    public List<TicketTypeResponse> ticketTypes(@RequestParam(required = false) String eventId) {
        return ticketService.ticketTypes(eventId);
    }

    /**
     * {@code GET /discount-codes?eventId=}.
     *
     * @param eventId optional event filter
     * @return discount codes
     */
    @GetMapping("/discount-codes")
    @PreAuthorize(Policies.TICKETS_VIEW)
    public List<DiscountCodeResponse> discountCodes(@RequestParam(required = false) String eventId) {
        return ticketService.discountCodes(eventId);
    }
}
