package vn.nhom10.smartevent.program;

import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.common.persistence.OwnedValueRow;
import vn.nhom10.smartevent.program.SessionRepository.SessionRow;
import vn.nhom10.smartevent.program.dto.ProgramMapper;
import vn.nhom10.smartevent.program.dto.RoomResponse;
import vn.nhom10.smartevent.program.dto.SessionResponse;
import vn.nhom10.smartevent.program.dto.SessionUpsertRequest;
import vn.nhom10.smartevent.program.dto.SpeakerResponse;

/** Event program: sessions, rooms and speakers (FE {@code api.program}). */
@Service
@Transactional(readOnly = true)
public class ProgramService {

    private final SessionRepository sessions;
    private final RoomRepository rooms;
    private final SpeakerRepository speakers;
    private final AuditService audit;
    private final IdGenerator ids;

    /**
     * Creates the service.
     *
     * @param sessions session repository
     * @param rooms room repository
     * @param speakers speaker repository
     * @param audit audit trail
     * @param ids id generator
     */
    public ProgramService(
            SessionRepository sessions,
            RoomRepository rooms,
            SpeakerRepository speakers,
            AuditService audit,
            IdGenerator ids) {
        this.sessions = sessions;
        this.rooms = rooms;
        this.speakers = speakers;
        this.audit = audit;
        this.ids = ids;
    }

    /**
     * Lists sessions with their speakers (two queries in total, whatever the number of sessions).
     *
     * @param eventId event filter, {@code null} for all
     * @param roomId room filter, {@code null} for all
     * @return sessions ordered by start, then id
     */
    public List<SessionResponse> listSessions(@Nullable String eventId, @Nullable String roomId) {
        final List<SessionRow> rows = sessions.findRows(eventId, roomId);
        if (rows.isEmpty()) {
            return Collections.emptyList();
        }
        final Map<String, List<String>> speakersBySession =
                sessions.findSpeakerIds(rows.stream().map(SessionRow::getId).toList()).stream()
                        .collect(Collectors.groupingBy(
                                OwnedValueRow::getOwnerId,
                                Collectors.mapping(OwnedValueRow::getValue, Collectors.toList())));
        return rows.stream()
                .map(row -> ProgramMapper.toResponse(
                        row, speakersBySession.getOrDefault(row.getId(), Collections.emptyList())))
                .toList();
    }

    /**
     * Returns one session.
     *
     * @param id session id
     * @return the session
     * @throws ApiException 404 {@code "Không tìm thấy phiên"}
     */
    public SessionResponse getSession(String id) {
        return sessions.findById(id).map(ProgramService::withSpeakers).orElseThrow(ProgramService::sessionNotFound);
    }

    /**
     * Lists rooms.
     *
     * @param eventId event filter, {@code null} for all
     * @return rooms ordered by name, then id
     */
    public List<RoomResponse> rooms(@Nullable String eventId) {
        return rooms.findRows(eventId).stream().map(ProgramMapper::toResponse).toList();
    }

    /**
     * Lists all speakers.
     *
     * @return speakers ordered by name, then id
     */
    public List<SpeakerResponse> speakers() {
        return speakers.findAllByOrderByNameAscIdAsc().stream()
                .map(ProgramMapper::toResponse)
                .toList();
    }

    /**
     * Creates a session (no {@code id}) or replaces an existing one. Overlaps with other sessions are allowed:
     * the FE shows them as conflicts ({@code SessionConflicts}), it does not block them.
     *
     * @param request validated body
     * @param actorId acting user, recorded in the audit log
     * @return the stored session
     * @throws ApiException 400 when {@code endAt} is not after {@code startAt}, the room is not in the event or a
     *     speaker does not exist; 404 {@code "Không tìm thấy phiên"} for an unknown {@code id}. Nothing is saved or
     *     audited on error.
     */
    @Transactional
    public SessionResponse upsertSession(SessionUpsertRequest request, String actorId) {
        validate(request);
        if (request.id() == null) {
            final Session created = sessions.save(new Session(
                    ids.next(Constants.IdPrefixes.SESSION),
                    request.eventId(),
                    request.roomId(),
                    request.title(),
                    request.track(),
                    request.startAt(),
                    request.endAt(),
                    request.speakerIds()));
            audit.record(actorId, AuditActions.SESSION_CREATE, request.title());
            return withSpeakers(created);
        }
        final Session session = sessions.findById(request.id()).orElseThrow(ProgramService::sessionNotFound);
        session.setEventId(request.eventId());
        session.setRoomId(request.roomId());
        session.setTitle(request.title());
        session.setTrack(request.track());
        session.setStartAt(request.startAt());
        session.setEndAt(request.endAt());
        session.setSpeakerIds(request.speakerIds());
        audit.record(actorId, AuditActions.SESSION_UPDATE, request.id());
        return withSpeakers(session);
    }

    private void validate(SessionUpsertRequest request) {
        if (!request.endAt().isAfter(request.startAt())) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.SESSION_END_BEFORE_START);
        }
        if (!rooms.existsByIdAndEventId(request.roomId(), request.eventId())) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.ROOM_NOT_IN_EVENT);
        }
        final Set<String> requested = new HashSet<>(request.speakerIds());
        if (!requested.isEmpty() && speakers.findExistingIds(requested).size() != requested.size()) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.UNKNOWN_SPEAKER);
        }
    }

    /** Maps a loaded entity; its speaker ids come from the element collection (one extra query). */
    private static SessionResponse withSpeakers(Session session) {
        return ProgramMapper.toResponse(session, List.copyOf(session.getSpeakerIds()));
    }

    private static ApiException sessionNotFound() {
        return ApiException.notFound(Constants.Labels.SESSION);
    }
}
