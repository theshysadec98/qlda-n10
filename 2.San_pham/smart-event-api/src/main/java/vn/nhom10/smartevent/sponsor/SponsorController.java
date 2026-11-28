package vn.nhom10.smartevent.sponsor;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.sponsor.dto.BenefitDoneRequest;
import vn.nhom10.smartevent.sponsor.dto.BoothVisitResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorBenefitResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorStageRequest;
import vn.nhom10.smartevent.sponsor.dto.SponsorshipResponse;

/**
 * {@code /sponsors}, {@code /sponsorships}, {@code /sponsor-benefits}, {@code /booth-visits}. Sponsor users are scoped
 * server-side to their own sponsor: the {@code sponsorId} filter is replaced by the linked sponsor id and another
 * sponsor's row answers 404. Writes are organizer-only.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class SponsorController {

    private final SponsorService sponsorService;

    /**
     * Creates the controller.
     *
     * @param sponsorService sponsors, sponsorships, benefits and booth visits
     */
    public SponsorController(SponsorService sponsorService) {
        this.sponsorService = sponsorService;
    }

    /**
     * {@code GET /sponsors?sponsorId=}.
     *
     * @param sponsorId optional sponsor filter (ignored for sponsor users: always their own)
     * @param user caller
     * @return sponsors ordered by name
     */
    @GetMapping("/sponsors")
    @PreAuthorize(Policies.SPONSORS_VIEW)
    public List<SponsorResponse> sponsors(@RequestParam(required = false) String sponsorId, CurrentUser user) {
        return sponsorService.list(Scope.sponsorId(user, sponsorId));
    }

    /**
     * {@code GET /sponsors/{id}}.
     *
     * @param id sponsor id
     * @param user caller
     * @return the sponsor; 404 when unknown or (for sponsor users) another sponsor
     */
    @GetMapping("/sponsors/{id}")
    @PreAuthorize(Policies.SPONSORS_VIEW)
    public SponsorResponse sponsor(@PathVariable String id, CurrentUser user) {
        return sponsorService.get(id, Scope.sponsorId(user, null));
    }

    /**
     * {@code GET /sponsorships?eventId=&sponsorId=}.
     *
     * @param eventId optional event filter
     * @param sponsorId optional sponsor filter (ignored for sponsor users: always their own)
     * @param user caller
     * @return sponsorships ordered by amount
     */
    @GetMapping("/sponsorships")
    @PreAuthorize(Policies.SPONSORS_VIEW)
    public List<SponsorshipResponse> sponsorships(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String sponsorId,
            CurrentUser user) {
        return sponsorService.sponsorships(eventId, Scope.sponsorId(user, sponsorId));
    }

    /**
     * {@code GET /sponsor-benefits?sponsorshipId=&sponsorId=&eventId=}. {@code eventId} is an optional addition to the
     * FE contract (the FE narrows benefits to the event's sponsorships itself).
     *
     * @param sponsorshipId optional sponsorship filter
     * @param sponsorId optional sponsor filter (ignored for sponsor users: always their own)
     * @param eventId optional event filter
     * @param user caller
     * @return benefits ordered by title
     */
    @GetMapping("/sponsor-benefits")
    @PreAuthorize(Policies.SPONSORS_VIEW)
    public List<SponsorBenefitResponse> benefits(
            @RequestParam(required = false) String sponsorshipId,
            @RequestParam(required = false) String sponsorId,
            @RequestParam(required = false) String eventId,
            CurrentUser user) {
        return sponsorService.benefits(eventId, sponsorshipId, Scope.sponsorId(user, sponsorId));
    }

    /**
     * {@code GET /booth-visits?sponsorId=&eventId=}. {@code eventId} is an optional addition to the FE contract: a
     * visit belongs to the event of its attendee.
     *
     * @param sponsorId optional sponsor filter (ignored for sponsor users: always their own)
     * @param eventId optional event filter
     * @param user caller
     * @return visits ordered by time
     */
    @GetMapping("/booth-visits")
    @PreAuthorize(Policies.SPONSORS_VIEW)
    public List<BoothVisitResponse> boothVisits(
            @RequestParam(required = false) String sponsorId,
            @RequestParam(required = false) String eventId,
            CurrentUser user) {
        return sponsorService.boothVisits(Scope.sponsorId(user, sponsorId), eventId);
    }

    /**
     * {@code PATCH /sponsorships/{id}/stage} (organizer).
     *
     * @param id sponsorship id
     * @param request {@code {stage}}
     * @param user caller (actor)
     * @return the updated sponsorship; 404 when unknown
     */
    @PatchMapping("/sponsorships/{id}/stage")
    @PreAuthorize(Policies.SPONSORS_MANAGE)
    public SponsorshipResponse updateStage(
            @PathVariable String id, @Valid @RequestBody SponsorStageRequest request, CurrentUser user) {
        return sponsorService.updateStage(id, request.stage(), user.id());
    }

    /**
     * {@code PATCH /sponsor-benefits/{id}} (organizer).
     *
     * @param id benefit id
     * @param request {@code {done}}
     * @param user caller (actor)
     * @return the updated benefit; 404 when unknown
     */
    @PatchMapping("/sponsor-benefits/{id}")
    @PreAuthorize(Policies.SPONSORS_MANAGE)
    public SponsorBenefitResponse updateBenefit(
            @PathVariable String id, @Valid @RequestBody BenefitDoneRequest request, CurrentUser user) {
        return sponsorService.updateBenefit(id, request.done(), user.id());
    }
}
