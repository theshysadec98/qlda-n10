package vn.nhom10.smartevent.sponsor;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.sponsor.dto.BoothVisitResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorBenefitResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorMapper;
import vn.nhom10.smartevent.sponsor.dto.SponsorResponse;
import vn.nhom10.smartevent.sponsor.dto.SponsorshipResponse;

/**
 * Sponsors, sponsorships, benefits and booth visits (FE {@code api.sponsors}, mock {@code sponsors.ts}).
 *
 * <p>Scoping contract: every {@code sponsorId} / {@code ownSponsorId} argument is already the effective value chosen by
 * the controller ({@code Scope.sponsorId}): a sponsor user's own id, {@code null} for roles that see every sponsor.
 * Reading another sponsor by id answers 404 exactly like an unknown id.
 */
@Service
@Transactional(readOnly = true)
public class SponsorService {

    private final SponsorRepository sponsors;
    private final SponsorshipRepository sponsorships;
    private final SponsorBenefitRepository benefits;
    private final BoothVisitRepository boothVisits;
    private final AuditService audit;

    /**
     * Creates the service.
     *
     * @param sponsors sponsor repository
     * @param sponsorships sponsorship repository
     * @param benefits benefit repository
     * @param boothVisits booth visit repository
     * @param audit audit trail
     */
    public SponsorService(
            SponsorRepository sponsors,
            SponsorshipRepository sponsorships,
            SponsorBenefitRepository benefits,
            BoothVisitRepository boothVisits,
            AuditService audit) {
        this.sponsors = sponsors;
        this.sponsorships = sponsorships;
        this.benefits = benefits;
        this.boothVisits = boothVisits;
        this.audit = audit;
    }

    /**
     * Lists sponsors.
     *
     * @param sponsorId sponsor filter, {@code null} for all
     * @return sponsors ordered by name, then id
     */
    public List<SponsorResponse> list(@Nullable String sponsorId) {
        return sponsors.findRows(sponsorId).stream()
                .map(SponsorMapper::toResponse)
                .toList();
    }

    /**
     * Returns one sponsor.
     *
     * @param id sponsor id
     * @param ownSponsorId the caller's own sponsor id when it is a sponsor user, otherwise {@code null}
     * @return the sponsor
     * @throws ApiException 404 {@code "Không tìm thấy nhà tài trợ"} when unknown or not the caller's own
     */
    public SponsorResponse get(String id, @Nullable String ownSponsorId) {
        if (ownSponsorId != null && !ownSponsorId.equals(id)) {
            throw ApiException.notFound(Constants.Labels.SPONSOR);
        }
        return sponsors.findById(id)
                .map(SponsorMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.SPONSOR));
    }

    /**
     * Lists sponsorships.
     *
     * @param eventId event filter, {@code null} for all
     * @param sponsorId sponsor filter, {@code null} for all
     * @return sponsorships ordered by amount (largest first), then id
     */
    public List<SponsorshipResponse> sponsorships(@Nullable String eventId, @Nullable String sponsorId) {
        return sponsorships.findRows(eventId, sponsorId).stream()
                .map(SponsorMapper::toResponse)
                .toList();
    }

    /**
     * Lists benefits.
     *
     * @param eventId event filter (via the sponsorship), {@code null} for all
     * @param sponsorshipId sponsorship filter, {@code null} for all
     * @param sponsorId sponsor filter (via the sponsorship), {@code null} for all
     * @return benefits ordered by title, then id
     */
    public List<SponsorBenefitResponse> benefits(
            @Nullable String eventId, @Nullable String sponsorshipId, @Nullable String sponsorId) {
        return benefits.findRows(eventId, sponsorshipId, sponsorId).stream()
                .map(SponsorMapper::toResponse)
                .toList();
    }

    /**
     * Lists booth visits.
     *
     * @param sponsorId sponsor filter, {@code null} for all
     * @param eventId event filter (event of the visiting attendee), {@code null} for all
     * @return visits ordered by time, then id
     */
    public List<BoothVisitResponse> boothVisits(@Nullable String sponsorId, @Nullable String eventId) {
        return boothVisits.findRows(sponsorId, null, eventId).stream()
                .map(SponsorMapper::toResponse)
                .toList();
    }

    /**
     * Moves a sponsorship to another pipeline stage (any stage to any stage, like the FE board). Audits
     * {@value AuditActions#SPONSOR_STAGE} (target = sponsorship id).
     *
     * @param id sponsorship id
     * @param stage new stage
     * @param actorId acting user (audit)
     * @return the updated sponsorship
     * @throws ApiException 404 {@code "Không tìm thấy gói tài trợ"} (nothing audited)
     */
    @Transactional
    public SponsorshipResponse updateStage(String id, SponsorStage stage, String actorId) {
        final Sponsorship sponsorship =
                sponsorships.findById(id).orElseThrow(() -> ApiException.notFound(Constants.Labels.SPONSORSHIP));
        sponsorship.setStage(stage);
        audit.record(actorId, AuditActions.SPONSOR_STAGE, id);
        return SponsorMapper.toResponse(sponsorship);
    }

    /**
     * Marks a benefit delivered or not. Audits {@value AuditActions#SPONSOR_BENEFIT} (target = benefit id).
     *
     * @param id benefit id
     * @param done new delivery flag
     * @param actorId acting user (audit)
     * @return the updated benefit
     * @throws ApiException 404 {@code "Không tìm thấy quyền lợi"} (nothing audited)
     */
    @Transactional
    public SponsorBenefitResponse updateBenefit(String id, boolean done, String actorId) {
        final SponsorBenefit benefit =
                benefits.findById(id).orElseThrow(() -> ApiException.notFound(Constants.Labels.SPONSOR_BENEFIT));
        benefit.setDone(done);
        audit.record(actorId, AuditActions.SPONSOR_BENEFIT, id);
        return SponsorMapper.toResponse(benefit);
    }
}
