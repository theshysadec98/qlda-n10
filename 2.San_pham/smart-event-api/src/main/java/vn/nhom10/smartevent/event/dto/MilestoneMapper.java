package vn.nhom10.smartevent.event.dto;

import vn.nhom10.smartevent.event.MilestoneFields;

/** Maps milestones (entity or list projection row) to {@link MilestoneResponse}. */
public final class MilestoneMapper {

    private MilestoneMapper() {}

    /**
     * Maps a milestone.
     *
     * @param milestone entity or projection row
     * @return response
     */
    public static MilestoneResponse toResponse(MilestoneFields milestone) {
        return new MilestoneResponse(
                milestone.getId(),
                milestone.getEventId(),
                milestone.getTitle(),
                milestone.getDueAt(),
                milestone.isDone());
    }
}
