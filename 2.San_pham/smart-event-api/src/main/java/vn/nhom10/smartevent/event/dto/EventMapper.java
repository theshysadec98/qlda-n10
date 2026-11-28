package vn.nhom10.smartevent.event.dto;

import vn.nhom10.smartevent.event.EventFields;

/** Maps events (entity or list projection row) to {@link EventResponse}. */
public final class EventMapper {

    private EventMapper() {}

    /**
     * Maps an event.
     *
     * @param event entity or projection row
     * @return response
     */
    public static EventResponse toResponse(EventFields event) {
        return new EventResponse(
                event.getId(),
                event.getName(),
                event.getSlug(),
                event.getVenue(),
                event.getStartAt(),
                event.getEndAt(),
                event.getStatus(),
                event.getCapacity(),
                event.getCoverUrl());
    }
}
