package vn.nhom10.smartevent.vendor;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link VendorDelivery}. */
public interface VendorDeliveryRepository extends JpaRepository<VendorDelivery, String> {

    /** Columns of a VendorDelivery list row. */
    interface VendorDeliveryRow extends VendorDeliveryFields {}

    /**
     * Lists rows with optional filters (a {@code null} filter is ignored).
     *
     * @param eventId eventId filter
     * @param vendorId vendorId filter
     * @param contractId contractId filter
     * @return rows ordered by dl.scheduledAt, dl.id
     */
    @Query("""
            select dl.id as id, dl.contractId as contractId, dl.item as item, dl.scheduledAt as scheduledAt, dl.status as status
            from VendorDelivery dl join VendorContract c on c.id = dl.contractId
            where (:eventId is null or c.eventId = :eventId)
            and (:vendorId is null or c.vendorId = :vendorId)
            and (:contractId is null or dl.contractId = :contractId)
            order by dl.scheduledAt, dl.id
            """)
    List<VendorDeliveryRow> findRows(
            @Param("eventId") String eventId,
            @Param("vendorId") String vendorId,
            @Param("contractId") String contractId);

    /**
     * Loads and row-locks one delivery (SELECT ... FOR UPDATE) for a status transition; call inside a transaction.
     *
     * @param id delivery id
     * @return the locked entity, if present
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from VendorDelivery d where d.id = :id")
    Optional<VendorDelivery> findForUpdateById(@Param("id") String id);
}
