package vn.nhom10.smartevent.program;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Persistence for {@link Speaker}. */
public interface SpeakerRepository extends JpaRepository<Speaker, String> {

    /** Columns of a speaker list row. */
    interface SpeakerRow {
        String getId();

        String getName();

        String getTitle();

        String getCompany();
    }

    /**
     * Lists all speakers.
     *
     * @return rows ordered by name, then id
     */
    List<SpeakerRow> findAllByOrderByNameAscIdAsc();

    /**
     * Returns which of the given ids exist, in one query.
     *
     * @param ids candidate speaker ids (non-empty)
     * @return the existing ones
     */
    @Query("select s.id from Speaker s where s.id in :ids")
    List<String> findExistingIds(@Param("ids") Collection<String> ids);
}
