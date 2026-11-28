package vn.nhom10.smartevent.program.dto;

import java.util.List;
import vn.nhom10.smartevent.program.RoomRepository.RoomRow;
import vn.nhom10.smartevent.program.SessionFields;
import vn.nhom10.smartevent.program.SpeakerRepository.SpeakerRow;

/** Maps program entities and projection rows to their FE-shaped responses. */
public final class ProgramMapper {

    private ProgramMapper() {}

    /**
     * Maps a session (entity or list projection row) with its speakers.
     *
     * @param row entity or projection row
     * @param speakerIds speaker ids of the session, in order
     * @return response
     */
    public static SessionResponse toResponse(SessionFields row, List<String> speakerIds) {
        return new SessionResponse(
                row.getId(),
                row.getEventId(),
                row.getRoomId(),
                row.getTitle(),
                row.getTrack(),
                row.getStartAt(),
                row.getEndAt(),
                speakerIds);
    }

    /**
     * Maps a room row.
     *
     * @param row projection row
     * @return response
     */
    public static RoomResponse toResponse(RoomRow row) {
        return new RoomResponse(row.getId(), row.getEventId(), row.getName(), row.getCapacity());
    }

    /**
     * Maps a speaker row.
     *
     * @param row projection row
     * @return response
     */
    public static SpeakerResponse toResponse(SpeakerRow row) {
        return new SpeakerResponse(row.getId(), row.getName(), row.getTitle(), row.getCompany());
    }
}
