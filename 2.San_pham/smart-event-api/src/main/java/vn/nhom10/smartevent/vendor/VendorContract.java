package vn.nhom10.smartevent.vendor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Contract between an event and a vendor; amounts in VND. */
@Entity
@Table(name = "vendor_contract")
public class VendorContract implements VendorContractFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "vendor_id", nullable = false)
    private String vendorId;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "value", nullable = false)
    private long value;

    @Column(name = "paid", nullable = false)
    private long paid;

    @Column(name = "status", nullable = false)
    private ContractStatus status;

    /** Required by JPA. */
    protected VendorContract() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public VendorContract(
            String id, String eventId, String vendorId, String title, long value, long paid, ContractStatus status) {
        this.id = id;
        this.eventId = eventId;
        this.vendorId = vendorId;
        this.title = title;
        this.value = value;
        this.paid = paid;
        this.status = status;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code vendorId}. */
    public String getVendorId() {
        return vendorId;
    }

    /** Returns {@code title}. */
    public String getTitle() {
        return title;
    }

    /** Returns {@code value}. */
    public long getValue() {
        return value;
    }

    /** Returns {@code paid}. */
    public long getPaid() {
        return paid;
    }

    /** Sets {@code paid}. */
    public void setPaid(long paid) {
        this.paid = paid;
    }

    /** Returns {@code status}. */
    public ContractStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(ContractStatus status) {
        this.status = status;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof VendorContract other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
