package vn.nhom10.smartevent.common.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Objects;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimNames;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

/** HS256 encoder/decoder pair sharing the configured secret; expiry is checked against the injected clock. */
@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties({JwtProperties.class, CorsProperties.class})
public class JwtConfig {

    private static final String HMAC_SHA256 = "HmacSHA256";

    /**
     * Token signer.
     *
     * @param props JWT settings
     * @return HS256 encoder
     */
    @Bean
    public JwtEncoder jwtEncoder(JwtProperties props) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey(props)));
    }

    /**
     * Token verifier: HS256 signature only, issuer {@link TokenClaims#ISSUER}, {@code exp}/{@code nbf} against
     * {@code clock} (default 60 s skew), and mandatory {@code exp}, non-blank {@code sub} and a known
     * {@link TokenClaims#ROLE}. A token failing any check is rejected by the filter (401), so
     * {@link CurrentUser#fromJwt} never sees an incomplete token.
     *
     * @param props JWT settings
     * @param clock business clock
     * @return decoder used by the resource server
     */
    @Bean
    public JwtDecoder jwtDecoder(JwtProperties props, Clock clock) {
        final NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(secretKey(props))
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        final JwtTimestampValidator timestamps = new JwtTimestampValidator();
        timestamps.setClock(clock);
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                timestamps,
                new JwtIssuerValidator(TokenClaims.ISSUER),
                new JwtClaimValidator<Instant>(JwtClaimNames.EXP, Objects::nonNull),
                new JwtClaimValidator<Object>(JwtClaimNames.SUB, JwtConfig::isNonBlankString),
                new JwtClaimValidator<Object>(TokenClaims.ROLE, JwtConfig::isKnownRole)));
        return decoder;
    }

    private static boolean isNonBlankString(Object claim) {
        return claim instanceof String value && !value.isBlank();
    }

    private static boolean isKnownRole(Object claim) {
        return claim instanceof String code && Role.tryFromCode(code).isPresent();
    }

    private static SecretKey secretKey(JwtProperties props) {
        return new SecretKeySpec(props.secret().getBytes(StandardCharsets.UTF_8), HMAC_SHA256);
    }
}
