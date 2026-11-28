package vn.nhom10.smartevent.program.dto;

import java.time.Instant;
import java.util.List;

/**
 * FE {@code Session} ({@code src/domain/program.ts}).
 *
 * @param id session id
 * @param eventId owning event
 * @param roomId room
 * @param title title
 * @param track track label
 * @param startAt start (ISO-8601 instant)
 * @param endAt end (ISO-8601 instant)
 * @param speakerIds speaker ids in display order (empty, never null)
 */
public record SessionResponse(
        String id,
        String eventId,
        String roomId,
        String title,
        String track,
        Instant startAt,
        Instant endAt,
        List<String> speakerIds) {}
