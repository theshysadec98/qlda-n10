package vn.nhom10.smartevent.program.rule;

import java.time.Instant;
import java.util.List;

/**
 * Lightweight session projection for conflict detection.
 *
 * @param id session id
 * @param roomId room id
 * @param startAt inclusive start
 * @param endAt exclusive end
 * @param speakerIds speaker ids
 */
public record SessionView(String id, String roomId, Instant startAt, Instant endAt, List<String> speakerIds) {}
