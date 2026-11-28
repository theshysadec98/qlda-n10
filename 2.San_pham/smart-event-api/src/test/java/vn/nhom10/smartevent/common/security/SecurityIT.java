package vn.nhom10.smartevent.common.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static vn.nhom10.smartevent.support.TestUsers.bearer;
import static vn.nhom10.smartevent.support.TestUsers.bearerToken;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.support.FixedClockConfig;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.support.TestUsers;

/** End-to-end checks of the filter chain, token validation, method security and CORS. */
@AutoConfigureMockMvc
@Import({FixedClockConfig.class, SecurityIT.ProbeController.class})
class SecurityIT extends PostgresIntegrationTest {

    private static final String BUDGET_PROBE = "/api/v1/test-probe/budget";
    private static final String ME_PROBE = "/api/v1/test-probe/me";
    private static final String UNAUTHENTICATED = "Chưa đăng nhập hoặc phiên đã hết hạn";
    private static final String HMAC_SHA256 = "HmacSHA256";
    private static final String HMAC_SHA512 = "HmacSHA512";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private JwtEncoder jwtEncoder;

    @Autowired
    private JwtProperties jwtProperties;

    @Test
    void protectedEndpoint_withoutToken_returns401ProblemDetail() throws Exception {
        // Given / Arrange
        final String path = BUDGET_PROBE;

        // When / Act
        final ResultActions result = mvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_expiredToken_returns401() throws Exception {
        // Given / Arrange
        final Clock thirteenHoursAgo = Clock.fixed(FixedClockConfig.NOW.minus(Duration.ofHours(13)), DateRanges.ZONE);
        final String expired =
                new JwtService(jwtEncoder, thirteenHoursAgo, jwtProperties).issue(TestUsers.ORGANIZER, "n");

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearerToken(expired)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_tokenSignedWithOtherKey_returns401() throws Exception {
        // Given / Arrange
        final JwtProperties otherKey = new JwtProperties("another-secret-that-is-long-enough-0123456789", null);
        final Clock now = Clock.fixed(FixedClockConfig.NOW, DateRanges.ZONE);
        final String forged =
                new JwtService(new JwtConfig().jwtEncoder(otherKey), now, otherKey).issue(TestUsers.ORGANIZER, "n");

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearerToken(forged)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_hs512TokenWithSameSecret_returns401() throws Exception {
        // Given / Arrange
        final String hs512 = sign("HS512", HMAC_SHA512, claims("\"sub\":\"u-organizer\",\"role\":\"organizer\""));

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearerToken(hs512)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_unsignedAlgNoneToken_returns401() throws Exception {
        // Given / Arrange
        final String unsigned = base64Url("{\"alg\":\"none\"}") + "."
                + base64Url(claims("\"sub\":\"u-organizer\",\"role\":\"organizer\"")) + ".";

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearerToken(unsigned)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_validSignatureWithoutExp_returns401() throws Exception {
        // Given / Arrange
        final String noExp = sign(
                "HS256",
                HMAC_SHA256,
                "{\"iss\":\"" + TokenClaims.ISSUER + "\",\"sub\":\"u-organizer\",\"role\":\"organizer\"}");

        // When / Act
        final ResultActions result = mvc.perform(get(ME_PROBE).with(bearerToken(noExp)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_validSignatureWithoutSub_returns401() throws Exception {
        // Given / Arrange
        final String noSub = sign("HS256", HMAC_SHA256, claims("\"role\":\"organizer\""));

        // When / Act
        final ResultActions result = mvc.perform(get(ME_PROBE).with(bearerToken(noSub)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_validSignatureWithUnknownRole_returns401() throws Exception {
        // Given / Arrange
        final String badRole = sign("HS256", HMAC_SHA256, claims("\"sub\":\"u-organizer\",\"role\":\"root\""));

        // When / Act
        final ResultActions result = mvc.perform(get(ME_PROBE).with(bearerToken(badRole)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.detail").value(UNAUTHENTICATED));
    }

    @Test
    void protectedEndpoint_malformedToken_returns401() throws Exception {
        // Given / Arrange
        final String garbage = "not-a-jwt";

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearerToken(garbage)));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void budgetManageEndpoint_vendor_returns403ProblemDetail() throws Exception {
        // Given / Arrange
        final CurrentUser vendor = TestUsers.VENDOR;

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearer(jwtService, vendor)));

        // Then / Assert
        result.andExpect(status().isForbidden())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.detail").value("Bạn không có quyền thực hiện thao tác này"));
    }

    @Test
    void budgetManageEndpoint_organizer_isAllowed() throws Exception {
        // Given / Arrange
        final CurrentUser organizer = TestUsers.ORGANIZER;

        // When / Act
        final ResultActions result = mvc.perform(get(BUDGET_PROBE).with(bearer(jwtService, organizer)));

        // Then / Assert
        result.andExpect(status().isOk()).andExpect(content().string("ok"));
    }

    @Test
    void currentUserArgument_resolvedFromToken() throws Exception {
        // Given / Arrange
        final CurrentUser vendor = TestUsers.VENDOR;

        // When / Act
        final ResultActions result = mvc.perform(get(ME_PROBE).with(bearer(jwtService, vendor)));

        // Then / Assert
        result.andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("u-vendor"))
                .andExpect(jsonPath("$.role").value("vendor"))
                .andExpect(jsonPath("$.vendorId").value("v-01"));
    }

    @Test
    void actuatorHealth_withoutToken_isPublic() throws Exception {
        // Given / Arrange
        final String path = "/actuator/health";

        // When / Act
        final ResultActions result = mvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void corsPreflight_allowedOrigin_isAccepted() throws Exception {
        // Given / Arrange
        final String origin = "http://localhost:5173";

        // When / Act
        final ResultActions result = mvc.perform(options(BUDGET_PROBE)
                .header(HttpHeaders.ORIGIN, origin)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET")
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "authorization"));

        // Then / Assert
        result.andExpect(status().isOk()).andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, origin));
    }

    @Test
    void corsPreflight_otherOrigin_isRejected() throws Exception {
        // Given / Arrange
        final String origin = "https://evil.example.com";

        // When / Act
        final ResultActions result = mvc.perform(options(BUDGET_PROBE)
                .header(HttpHeaders.ORIGIN, origin)
                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"));

        // Then / Assert
        result.andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }

    /** Claims JSON with a valid issuer, iat and exp (now + 1 h) plus the given extra members. */
    private static String claims(String extraMembers) {
        final long now = FixedClockConfig.NOW.getEpochSecond();
        return "{\"iss\":\"" + TokenClaims.ISSUER + "\",\"iat\":" + now + ",\"exp\":" + (now + 3600) + ","
                + extraMembers + "}";
    }

    /** Hand-built compact JWS so tests can pick algorithms and claims the application encoder never emits. */
    private String sign(String alg, String macAlgorithm, String claimsJson) throws Exception {
        final String signingInput =
                base64Url("{\"alg\":\"" + alg + "\",\"typ\":\"JWT\"}") + "." + base64Url(claimsJson);
        final Mac mac = Mac.getInstance(macAlgorithm);
        mac.init(new SecretKeySpec(jwtProperties.secret().getBytes(StandardCharsets.UTF_8), macAlgorithm));
        final byte[] signature = mac.doFinal(signingInput.getBytes(StandardCharsets.US_ASCII));
        return signingInput + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(signature);
    }

    private static String base64Url(String json) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(json.getBytes(StandardCharsets.UTF_8));
    }

    /** Test-only endpoints guarded like real organizer-only APIs. */
    @RestController
    static class ProbeController {

        @GetMapping(BUDGET_PROBE)
        @PreAuthorize("@perm.can(authentication, 'budget', 'manage')")
        String budget() {
            return "ok";
        }

        @GetMapping(ME_PROBE)
        CurrentUser me(CurrentUser user) {
            return user;
        }
    }
}
