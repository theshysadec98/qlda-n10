package vn.nhom10.smartevent.ticketing.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.nhom10.smartevent.ticketing.TicketStatus;

/**
 * FE {@code Ticket} ({@code src/domain/ticket.ts}); {@code nfcUid} is omitted when absent.
 *
 * @param id ticket id
 * @param code ticket code, e.g. {@code VTS-0300}
 * @param eventId event id
 * @param ticketTypeId ticket type id
 * @param attendeeId owner attendee id
 * @param orderId order that issued the ticket
 * @param status lifecycle status
 * @param nfcUid NFC uid or null
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record TicketResponse(
        String id,
        String code,
        String eventId,
        String ticketTypeId,
        String attendeeId,
        String orderId,
        TicketStatus status,
        String nfcUid) {}
