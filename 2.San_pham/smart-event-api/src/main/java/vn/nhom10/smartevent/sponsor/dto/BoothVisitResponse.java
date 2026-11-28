package vn.nhom10.smartevent.sponsor.dto;

import java.time.Instant;

/**
 * FE {@code BoothVisit} ({@code src/domain/sponsor.ts}).
 *
 * @param id visit id
 * @param sponsorId visited sponsor
 * @param attendeeId visiting attendee
 * @param at visit time
 */
public record BoothVisitResponse(String id, String sponsorId, String attendeeId, Instant at) {}
