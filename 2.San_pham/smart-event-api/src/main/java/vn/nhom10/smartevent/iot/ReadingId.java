package vn.nhom10.smartevent.iot;

import java.io.Serializable;
import java.time.Instant;

/**
 * Composite primary key of {@link Reading}.
 *
 * @param deviceId device that produced the reading
 * @param at measurement time
 */
public record ReadingId(String deviceId, Instant at) implements Serializable {}
