package vn.nhom10.smartevent.sponsor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link SponsorBenefit}. */
public interface SponsorBenefitRepository extends JpaRepository<SponsorBenefit, String> {

    /** Columns of a sponsor benefit list row. */
    interface SponsorBenefitRow extends SponsorBenefitFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param sponsorshipId sponsorshipId filter
     * @param sponsorId sponsor filter (via the sponsorship)
     * @return rows ordered by b.title, b.id
     */
    @Query("""
            select b.id as id, b.sponsorshipId as sponsorshipId, b.title as title, b.done as done
            from SponsorBenefit b join Sponsorship ss on ss.id = b.sponsorshipId
            where (:eventId is null or ss.eventId = :eventId)
            and (:sponsorshipId is null or b.sponsorshipId = :sponsorshipId)
              and (:sponsorId is null or ss.sponsorId = :sponsorId)
            order by b.title, b.id
            """)
    List<SponsorBenefitRow> findRows(
            @Param("eventId") String eventId,
            @Param("sponsorshipId") String sponsorshipId,
            @Param("sponsorId") String sponsorId);
}
