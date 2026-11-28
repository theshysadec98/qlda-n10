package vn.nhom10.smartevent.common.security;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Access-token settings ({@code smartevent.jwt.*}). There is no default secret: the application refuses to
 * start when it is missing or shorter than 32 bytes (HS256 key size).
 *
 * @param secret HMAC key; only the dev/test profiles ship a (dev-only) value
 * @param ttl token lifetime, 12 hours when not configured
 */
@ConfigurationProperties(prefix = "smartevent.jwt")
public record JwtProperties(String secret, Duration ttl) {

    /** Minimum key length for HS256. */
    public static final int MIN_SECRET_BYTES = 32;

    /** Lifetime used when {@code smartevent.jwt.ttl} is not set. */
    public static final Duration DEFAULT_TTL = Duration.ofHours(12);

    /**
     * Validates the secret and applies the TTL default.
     *
     * @throws IllegalArgumentException if the secret is missing or shorter than {@link #MIN_SECRET_BYTES} bytes
     */
    public JwtProperties {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalArgumentException(
                    "smartevent.jwt.secret must be set and at least " + MIN_SECRET_BYTES + " bytes long");
        }
        ttl = Objects.requireNonNullElse(ttl, DEFAULT_TTL);
    }

    /** Hides the secret from logs and failure analyzers. */
    @Override
    public String toString() {
        return "JwtProperties[secret=***, ttl=" + ttl + "]";
    }
}
