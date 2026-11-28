package vn.nhom10.smartevent.event.dto;

import java.time.Instant;

/**
 * FE {@code Milestone} ({@code src/domain/event.ts}).
 *
 * @param id milestone id
 * @param eventId owning event
 * @param title title
 * @param dueAt due date (ISO-8601 instant)
 * @param done whether it is reached
 */
public record MilestoneResponse(String id, String eventId, String title, Instant dueAt, boolean done) {}
