package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Scheduled delivery of a contract item. */
@Entity
@Table(name = "vendor_delivery")
public class VendorDelivery implements VendorDeliveryFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "contract_id", nullable = false)
    private String contractId;

    @Column(name = "item", nullable = false)
    private String item;

    @Column(name = "scheduled_at", nullable = false)
    private Instant scheduledAt;

    @Column(name = "status", nullable = false)
    private DeliveryStatus status;

    /** Required by JPA. */
    protected VendorDelivery() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public VendorDelivery(String id, String contractId, String item, Instant scheduledAt, DeliveryStatus status) {
        this.id = id;
        this.contractId = contractId;
        this.item = item;
        this.scheduledAt = scheduledAt;
        this.status = status;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code contractId}. */
    public String getContractId() {
        return contractId;
    }

    /** Returns {@code item}. */
    public String getItem() {
        return item;
    }

    /** Returns {@code scheduledAt}. */
    public Instant getScheduledAt() {
        return scheduledAt;
    }

    /** Returns {@code status}. */
    public DeliveryStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(DeliveryStatus status) {
        this.status = status;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof VendorDelivery other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
