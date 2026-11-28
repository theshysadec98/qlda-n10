package vn.nhom10.smartevent.admin;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;

/** Audit trail entry of a user action. */
@Entity
@Table(name = "audit_log")
public class AuditLog implements AuditLogFields {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "user_id", nullable = false)
    private String userId;

    @Column(name = "action", nullable = false)
    private String action;

    @Column(name = "target", nullable = false)
    private String target;

    @Column(name = "at", nullable = false)
    private Instant at;

    /** Insertion sequence assigned by the database; breaks ties between entries with the same time. */
    @Column(name = "seq", insertable = false, updatable = false)
    private Long seq;

    /** Required by JPA. */
    protected AuditLog() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public AuditLog(String id, String userId, String action, String target, Instant at) {
        this.id = id;
        this.userId = userId;
        this.action = action;
        this.target = target;
        this.at = at;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code userId}. */
    public String getUserId() {
        return userId;
    }

    /** Returns {@code action}. */
    public String getAction() {
        return action;
    }

    /** Returns {@code target}. */
    public String getTarget() {
        return target;
    }

    /** Returns {@code at}. */
    public Instant getAt() {
        return at;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof AuditLog other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
