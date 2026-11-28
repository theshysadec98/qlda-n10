package vn.nhom10.smartevent.ticketing.dto;

import java.time.Instant;

/**
 * FE {@code TicketType} ({@code src/domain/ticket.ts}).
 *
 * @param id ticket type id
 * @param eventId event id
 * @param name display name
 * @param price price in VND
 * @param quota total quota
 * @param sold tickets sold
 * @param salesStart inclusive sales start
 * @param salesEnd inclusive sales end
 */
public record TicketTypeResponse(
        String id,
        String eventId,
        String name,
        long price,
        int quota,
        int sold,
        Instant salesStart,
        Instant salesEnd) {}
