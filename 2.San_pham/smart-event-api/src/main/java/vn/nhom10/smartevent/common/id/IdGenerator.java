package vn.nhom10.smartevent.common.id;

import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Generates ids for rows created through the API: {@code <prefix>-<random UUID>} (prefixes in
 * {@code Constants.IdPrefixes}). Collision-free without a sequence or a read-before-write, and never equal to a
 * seed id ({@code e1}, {@code ses-e1-01}, ...). A bean so tests can stub it.
 */
@Component
public class IdGenerator {

    private static final String SEPARATOR = "-";

    /**
     * Returns a new id.
     *
     * @param prefix entity prefix, e.g. {@code "ses"}
     * @return {@code prefix + "-" + uuid}
     */
    public String next(String prefix) {
        return prefix + SEPARATOR + UUID.randomUUID();
    }
}
