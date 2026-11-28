package vn.nhom10.smartevent.vendor;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Vendor}. */
public interface VendorRepository extends JpaRepository<Vendor, String> {

    /** Columns of a vendor list row. */
    interface VendorRow extends VendorFields {}

    /**
     * Lists vendors with optional filters (a {@code null} filter is ignored).
     *
     * @param category category filter
     * @param vendorId vendor filter (the caller's own id for vendor users)
     * @return rows ordered by name, then id
     */
    @Query("""
            select v.id as id, v.name as name, v.category as category, v.contactName as contactName,
                   v.phone as phone, v.rating as rating
            from Vendor v
            where (:category is null or v.category = :category)
              and (:vendorId is null or v.id = :vendorId)
            order by v.name, v.id
            """)
    List<VendorRow> findRows(@Param("category") VendorCategory category, @Param("vendorId") String vendorId);
}
