package vn.nhom10.smartevent.common.persistence;

import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Transient;
import org.springframework.data.domain.Persistable;

/**
 * Base of entities whose String id is assigned by the application ({@code IdGenerator}) and that are created in
 * bulk through the API. Spring Data cannot tell such an entity is new from its id, so {@code save} would
 * {@code merge} it: one {@code SELECT} per row before the insert. Being {@link Persistable} lets
 * {@code save}/{@code saveAll} call {@code persist} directly for an instance built with {@code new}; once loaded
 * or persisted it is no longer new.
 *
 * <p>Caveats (callers must respect them):
 *
 * <ul>
 *   <li><b>No upsert by {@code new}:</b> {@code save(new X(existingId, ...))} is an insert and fails with a
 *       duplicate-key violation (409 through the handler). To update, load the entity and change it (dirty
 *       checking), as the services do.
 *   <li><b>No delete of a {@code new} instance:</b> Spring Data's {@code delete(entity)} silently does nothing for
 *       an entity that reports {@code isNew()}. Delete a loaded instance or use {@code deleteById}.
 *   <li>Instances deserialized or built outside the persistence context always report new; never pass them to
 *       {@code save} for an existing row.
 * </ul>
 */
@MappedSuperclass
public abstract class AssignedIdEntity implements Persistable<String> {

    @Transient
    private boolean persisted;

    /**
     * Whether the instance was built in memory and never stored nor loaded.
     *
     * @return true until persisted or loaded
     */
    @Override
    public boolean isNew() {
        return !persisted;
    }

    /** Marks the instance as stored (JPA callback after load or insert). */
    @PostLoad
    @PostPersist
    void markPersisted() {
        persisted = true;
    }
}
