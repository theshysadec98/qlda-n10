package vn.nhom10.smartevent.common.security;

import java.util.Collections;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

/**
 * Browser origins allowed to call the API ({@code smartevent.cors.allowed-origins}); empty means no
 * cross-origin access.
 *
 * @param allowedOrigins exact origins, e.g. {@code http://localhost:5173}
 */
@ConfigurationProperties(prefix = "smartevent.cors")
public record CorsProperties(List<String> allowedOrigins) {

    /** Treats a missing list, and blank entries (unset env var), as "no origins". */
    public CorsProperties {
        allowedOrigins = allowedOrigins == null
                ? Collections.emptyList()
                : allowedOrigins.stream().filter(StringUtils::hasText).toList();
    }
}
