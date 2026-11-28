package vn.nhom10.smartevent.program;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.program.dto.RoomResponse;
import vn.nhom10.smartevent.program.dto.SessionResponse;
import vn.nhom10.smartevent.program.dto.SessionUpsertRequest;
import vn.nhom10.smartevent.program.dto.SpeakerResponse;

/** {@code /sessions}, {@code /rooms}, {@code /speakers}: reads need {@code program:view}, writes {@code manage}. */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class ProgramController {

    private final ProgramService programService;

    /**
     * Creates the controller.
     *
     * @param programService program service
     */
    public ProgramController(ProgramService programService) {
        this.programService = programService;
    }

    /**
     * {@code GET /sessions?eventId=&roomId=}.
     *
     * @param eventId optional event filter
     * @param roomId optional room filter
     * @return sessions ordered by start
     */
    @GetMapping("/sessions")
    @PreAuthorize(Policies.PROGRAM_VIEW)
    public List<SessionResponse> sessions(
            @RequestParam(required = false) String eventId, @RequestParam(required = false) String roomId) {
        return programService.listSessions(eventId, roomId);
    }

    /**
     * {@code GET /sessions/{id}}.
     *
     * @param id session id
     * @return the session; 404 when unknown
     */
    @GetMapping("/sessions/{id}")
    @PreAuthorize(Policies.PROGRAM_VIEW)
    public SessionResponse session(@PathVariable String id) {
        return programService.getSession(id);
    }

    /**
     * {@code PUT /sessions}: create without {@code id}, replace with {@code id}.
     *
     * @param request validated body
     * @param user caller (audit actor)
     * @return the stored session
     */
    @PutMapping("/sessions")
    @PreAuthorize(Policies.PROGRAM_MANAGE)
    public SessionResponse upsertSession(@Valid @RequestBody SessionUpsertRequest request, CurrentUser user) {
        return programService.upsertSession(request, user.id());
    }

    /**
     * {@code GET /rooms?eventId=}.
     *
     * @param eventId optional event filter
     * @return rooms ordered by name
     */
    @GetMapping("/rooms")
    @PreAuthorize(Policies.PROGRAM_VIEW)
    public List<RoomResponse> rooms(@RequestParam(required = false) String eventId) {
        return programService.rooms(eventId);
    }

    /**
     * {@code GET /speakers}.
     *
     * @return all speakers ordered by name
     */
    @GetMapping("/speakers")
    @PreAuthorize(Policies.PROGRAM_VIEW)
    public List<SpeakerResponse> speakers() {
        return programService.speakers();
    }
}
