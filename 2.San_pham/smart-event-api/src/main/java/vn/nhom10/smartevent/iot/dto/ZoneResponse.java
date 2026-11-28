package vn.nhom10.smartevent.iot.dto;

/**
 * FE {@code Zone} ({@code src/domain/iot.ts}); x/y/w/h are percentages (0..100).
 *
 * @param id zone id
 * @param eventId event
 * @param name zone name
 * @param capacity capacity in people
 * @param x left edge
 * @param y top edge
 * @param w width
 * @param h height
 */
public record ZoneResponse(
        String id, String eventId, String name, int capacity, double x, double y, double w, double h) {}
