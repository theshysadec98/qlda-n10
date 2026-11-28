package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;
import vn.nhom10.smartevent.common.persistence.AssignedIdEntity;

/** Issued ticket. */
@Entity
@Table(name = "ticket")
public class Ticket extends AssignedIdEntity implements TicketFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "code", nullable = false)
    private String code;

    @Column(name = "event_id", nullable = false)
    private String eventId;

    @Column(name = "ticket_type_id", nullable = false)
    private String ticketTypeId;

    @Column(name = "attendee_id", nullable = false)
    private String attendeeId;

    @Column(name = "order_id", nullable = false)
    private String orderId;

    @Column(name = "status", nullable = false)
    private TicketStatus status;

    @Column(name = "nfc_uid")
    private String nfcUid;

    /** Required by JPA. */
    protected Ticket() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Ticket(
            String id,
            String code,
            String eventId,
            String ticketTypeId,
            String attendeeId,
            String orderId,
            TicketStatus status,
            String nfcUid) {
        this.id = id;
        this.code = code;
        this.eventId = eventId;
        this.ticketTypeId = ticketTypeId;
        this.attendeeId = attendeeId;
        this.orderId = orderId;
        this.status = status;
        this.nfcUid = nfcUid;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code code}. */
    public String getCode() {
        return code;
    }

    /** Returns {@code eventId}. */
    public String getEventId() {
        return eventId;
    }

    /** Returns {@code ticketTypeId}. */
    public String getTicketTypeId() {
        return ticketTypeId;
    }

    /** Returns {@code attendeeId}. */
    public String getAttendeeId() {
        return attendeeId;
    }

    /** Returns {@code orderId}. */
    public String getOrderId() {
        return orderId;
    }

    /** Returns {@code status}. */
    public TicketStatus getStatus() {
        return status;
    }

    /** Sets {@code status}. */
    public void setStatus(TicketStatus status) {
        this.status = status;
    }

    /** Returns {@code nfcUid}. */
    public String getNfcUid() {
        return nfcUid;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Ticket other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
