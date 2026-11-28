package vn.nhom10.smartevent.sponsor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Sponsor}. */
public interface SponsorRepository extends JpaRepository<Sponsor, String> {

    /** Columns of a sponsor list row. */
    interface SponsorRow extends SponsorFields {}

    /**
     * Lists sponsors.
     *
     * @param sponsorId sponsor filter (the caller's own id for sponsor users), {@code null} for all
     * @return rows ordered by name, then id
     */
    @Query("""
            select sp.id as id, sp.name as name, sp.logoUrl as logoUrl, sp.contactName as contactName
            from Sponsor sp
            where (:sponsorId is null or sp.id = :sponsorId)
            order by sp.name, sp.id
            """)
    List<SponsorRow> findRows(@Param("sponsorId") String sponsorId);
}
