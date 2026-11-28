package vn.nhom10.smartevent.sponsor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Sponsorship}. */
public interface SponsorshipRepository extends JpaRepository<Sponsorship, String> {

    /** Columns of a sponsorship list row. */
    interface SponsorshipRow extends SponsorshipFields {}

    /**
     * Lists sponsorships with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param sponsorId sponsor filter (the caller's own id for sponsor users)
     * @return rows ordered by amount (largest first), then id
     */
    @Query("""
            select ss.id as id, ss.eventId as eventId, ss.sponsorId as sponsorId, ss.tier as tier,
                   ss.amount as amount, ss.stage as stage
            from Sponsorship ss
            where (:eventId is null or ss.eventId = :eventId)
              and (:sponsorId is null or ss.sponsorId = :sponsorId)
            order by ss.amount desc, ss.id
            """)
    List<SponsorshipRow> findRows(@Param("eventId") String eventId, @Param("sponsorId") String sponsorId);
}
