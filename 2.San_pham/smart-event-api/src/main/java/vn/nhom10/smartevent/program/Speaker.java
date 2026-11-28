package vn.nhom10.smartevent.program;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.Objects;

/** Conference speaker. */
@Entity
@Table(name = "speaker")
public class Speaker {

    @Id
    @Column(name = "id")
    private String id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "title", nullable = false)
    private String title;

    @Column(name = "company", nullable = false)
    private String company;

    /** Required by JPA. */
    protected Speaker() {}

    /**
     * Creates the entity with every field.
     *
     * @param id primary key (seed-style string id)
     */
    public Speaker(String id, String name, String title, String company) {
        this.id = id;
        this.name = name;
        this.title = title;
        this.company = company;
    }

    /** Returns {@code id}. */
    public String getId() {
        return id;
    }

    /** Returns {@code name}. */
    public String getName() {
        return name;
    }

    /** Returns {@code title}. */
    public String getTitle() {
        return title;
    }

    /** Returns {@code company}. */
    public String getCompany() {
        return company;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Speaker other)) {
            return false;
        }
        return id != null && id.equals(other.getId());
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(id);
    }
}
