package vn.nhom10.smartevent.program.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code PUT /sessions} (FE {@code SessionInput}): without {@code id} the session is created, with
 * {@code id} it is replaced. Cross-entity rules (time range, room of the event, known speakers) are checked by
 * {@code ProgramService}.
 *
 * @param id session to replace, or null to create
 * @param eventId owning event
 * @param roomId room, must belong to {@code eventId}
 * @param title title
 * @param track track label
 * @param startAt start
 * @param endAt end, after {@code startAt}
 * @param speakerIds existing speaker ids in display order (may be empty)
 */
public record SessionUpsertRequest(
        String id,

        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotBlank(message = Constants.Validation.ROOM_REQUIRED)
        String roomId,

        @NotBlank(message = Constants.Validation.SESSION_TITLE_REQUIRED)
        String title,

        @NotBlank(message = Constants.Validation.TRACK_REQUIRED)
        String track,

        @NotNull(message = Constants.Validation.SESSION_START_REQUIRED)
        Instant startAt,

        @NotNull(message = Constants.Validation.SESSION_END_REQUIRED)
        Instant endAt,

        @NotNull(message = Constants.Validation.SPEAKERS_INVALID)
        List<@NotBlank(message = Constants.Validation.SPEAKERS_INVALID) String> speakerIds) {}
