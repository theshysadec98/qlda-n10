package vn.nhom10.smartevent.program.dto;

/**
 * FE {@code Room} ({@code src/domain/program.ts}).
 *
 * @param id room id
 * @param eventId owning event
 * @param name name
 * @param capacity seats
 */
public record RoomResponse(String id, String eventId, String name, int capacity) {}
