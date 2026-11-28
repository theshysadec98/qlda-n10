package vn.nhom10.smartevent.checkin;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.checkin.dto.CheckInMapper;
import vn.nhom10.smartevent.checkin.dto.CheckInRequest;
import vn.nhom10.smartevent.checkin.dto.CheckInResponse;
import vn.nhom10.smartevent.checkin.dto.CheckInResultResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.staff.StaffRepository;
import vn.nhom10.smartevent.ticketing.Ticket;
import vn.nhom10.smartevent.ticketing.TicketRepository;
import vn.nhom10.smartevent.ticketing.TicketStatus;
import vn.nhom10.smartevent.ticketing.dto.TicketResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketingMapper;
import vn.nhom10.smartevent.ticketing.rule.CheckInResult;
import vn.nhom10.smartevent.ticketing.rule.CheckInValidator;
import vn.nhom10.smartevent.ticketing.rule.TicketView;

/**
 * Gate check-in (FE {@code api.checkins}), with the checks and effects of the mock {@code checkins.ts}.
 *
 * <p>A rejected scan is not an error: it is answered {@code ok: false} with the reason and writes nothing (no row, no
 * audit), like the mock. Only a malformed body fails (400).
 *
 * <p>Concurrency: the ticket row is locked ({@code PESSIMISTIC_WRITE}) before validation and stays locked until
 * commit, so two gates scanning the same ticket serialize and the second sees {@code used}; the unique
 * {@code check_in.ticket_id} constraint is the backstop.
 */
@Service
@Transactional(readOnly = true)
public class CheckInService {

    private final TicketRepository tickets;
    private final CheckInRepository checkIns;
    private final StaffRepository staff;
    private final AuditService audit;
    private final IdGenerator ids;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param tickets ticket repository (row lock by code)
     * @param checkIns check-in repository
     * @param staff staff repository (scanning staff must exist)
     * @param audit audit trail
     * @param ids id generator
     * @param clock business clock (check-in time)
     */
    public CheckInService(
            TicketRepository tickets,
            CheckInRepository checkIns,
            StaffRepository staff,
            AuditService audit,
            IdGenerator ids,
            Clock clock) {
        this.tickets = tickets;
        this.checkIns = checkIns;
        this.staff = staff;
        this.audit = audit;
        this.ids = ids;
        this.clock = clock;
    }

    /**
     * Lists check-ins (filters applied in SQL).
     *
     * @param eventId event filter, {@code null} for all
     * @param staffId staff filter, {@code null} for all (staff users see the whole event, like the FE counter)
     * @return check-ins, newest first
     */
    public List<CheckInResponse> list(@Nullable String eventId, @Nullable String staffId) {
        return checkIns.findRows(eventId, staffId).stream()
                .map(CheckInMapper::toResponse)
                .toList();
    }

    /**
     * Returns one check-in.
     *
     * @param id check-in id
     * @return the check-in
     * @throws ApiException 404 {@code "Không tìm thấy lượt check-in"} when unknown
     */
    public CheckInResponse get(String id) {
        return checkIns.findById(id)
                .map(CheckInMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.CHECK_IN));
    }

    /**
     * Scans a ticket code at a gate: trims it, row-locks the ticket matched case-insensitively, validates it with
     * {@link CheckInValidator} and, when valid, marks it {@code used}, records the check-in and audits
     * {@code Check-in vé} (target = ticket code). The row records {@code actorId} as {@code checked_in_by} and the
     * staff id only when it names an existing staff member (otherwise {@code null}: an organizer scanning without a
     * staff profile, e.g. the FE sending its user id, is not an error).
     *
     * @param request scanned code, event, method and gate
     * @param staffId requested scanning staff id (the caller's own for staff users, the body's for organizers)
     * @param actorId acting user (audit, {@code checked_in_by})
     * @return {@code ok: true} with the updated ticket and the check-in, or {@code ok: false} with the reason
     */
    @Transactional
    public CheckInResultResponse checkIn(CheckInRequest request, @Nullable String staffId, String actorId) {
        final String code = request.code().trim();
        final Optional<Ticket> ticket = code.isEmpty() ? Optional.empty() : tickets.findForUpdateByCodeIgnoreCase(code);
        final CheckInResult result =
                CheckInValidator.validate(code, request.eventId(), ticket.map(CheckInService::toView));
        if (!result.ok()) {
            return new CheckInResultResponse(
                    false,
                    result.reason(),
                    ticket.map(TicketingMapper::toResponse).orElse(null),
                    null);
        }
        final Ticket checkedIn = ticket.orElseThrow();
        checkedIn.setStatus(TicketStatus.USED);
        final CheckIn saved = checkIns.save(new CheckIn(
                ids.next(Constants.IdPrefixes.CHECK_IN),
                checkedIn.getId(),
                request.eventId(),
                request.method(),
                request.gate(),
                existingStaffId(staffId),
                actorId,
                clock.instant()));
        audit.record(actorId, AuditActions.CHECK_IN, checkedIn.getCode());
        final TicketResponse ticketResponse = TicketingMapper.toResponse(checkedIn);
        return new CheckInResultResponse(true, null, ticketResponse, CheckInMapper.toResponse(saved));
    }

    @Nullable
    private String existingStaffId(@Nullable String staffId) {
        return StringUtils.hasText(staffId) && staff.existsById(staffId) ? staffId : null;
    }

    private static TicketView toView(Ticket ticket) {
        return new TicketView(ticket.getId(), ticket.getCode(), ticket.getEventId(), ticket.getStatus());
    }
}
