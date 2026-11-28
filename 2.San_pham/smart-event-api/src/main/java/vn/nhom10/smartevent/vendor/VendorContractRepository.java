package vn.nhom10.smartevent.vendor;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link VendorContract}. */
public interface VendorContractRepository extends JpaRepository<VendorContract, String> {

    /** Columns of a vendor contract list row. */
    interface VendorContractRow extends VendorContractFields {}

    /**
     * Lists contracts with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId event filter
     * @param vendorId vendor filter (the caller's own id for vendor users)
     * @return rows ordered by title, then id
     */
    @Query("""
            select c.id as id, c.eventId as eventId, c.vendorId as vendorId, c.title as title, c.value as value,
                   c.paid as paid, c.status as status
            from VendorContract c
            where (:eventId is null or c.eventId = :eventId)
              and (:vendorId is null or c.vendorId = :vendorId)
            order by c.title, c.id
            """)
    List<VendorContractRow> findRows(@Param("eventId") String eventId, @Param("vendorId") String vendorId);

    /**
     * Loads one contract row.
     *
     * @param id contract id
     * @return the row, if present
     */
    @Query("""
            select c.id as id, c.eventId as eventId, c.vendorId as vendorId, c.title as title, c.value as value,
                   c.paid as paid, c.status as status
            from VendorContract c
            where c.id = :id
            """)
    Optional<VendorContractRow> findRowById(@Param("id") String id);

    /**
     * Returns the owning vendor of a contract.
     *
     * @param id contract id
     * @return vendor id, if the contract exists
     */
    @Query("select c.vendorId from VendorContract c where c.id = :id")
    Optional<String> findVendorIdById(@Param("id") String id);
}
