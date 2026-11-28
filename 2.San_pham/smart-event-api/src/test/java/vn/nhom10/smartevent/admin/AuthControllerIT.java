package vn.nhom10.smartevent.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import vn.nhom10.smartevent.common.security.Role;
import vn.nhom10.smartevent.common.security.TokenClaims;
import vn.nhom10.smartevent.common.time.DateRanges;
import vn.nhom10.smartevent.support.FixedClockConfig;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.system.DemoDataLoader;

@AutoConfigureMockMvc
@Import(FixedClockConfig.class)
class AuthControllerIT extends PostgresIntegrationTest {

    private static final String LOGIN = "/api/v1/auth/demo-login";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private DemoDataLoader loader;

    @Autowired
    private JwtDecoder jwtDecoder;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository users;

    @BeforeEach
    void seed() {
        loader.load(DateRanges.localDate(FixedClockConfig.NOW), FixedClockConfig.NOW);
    }

    @AfterEach
    void cleanUp() {
        loader.clear();
    }

    @Test
    void demoLogin_vendor_returnsTokenWithVendorIdClaimAndFrontendUser() throws Exception {
        // Given / Arrange
        final String body = "{\"userId\":\"u-vendor\"}";

        // When / Act
        final MvcResult result = mvc.perform(
                        post(LOGIN).contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn();

        // Then / Assert
        assertEquals(200, result.getResponse().getStatus());
        final JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        final Jwt jwt = jwtDecoder.decode(json.get("token").asText());
        assertEquals("u-vendor", jwt.getSubject());
        assertEquals("vendor", jwt.getClaimAsString(TokenClaims.ROLE));
        assertEquals("v-01", jwt.getClaimAsString(TokenClaims.VENDOR_ID));
        final JsonNode user = json.get("user");
        assertEquals("u-vendor", user.get("id").asText());
        assertEquals("Vũ Thanh Tùng", user.get("name").asText());
        assertEquals("tung.vu@sonicstage.example.vn", user.get("email").asText());
        assertEquals("vendor", user.get("role").asText());
        assertEquals("v-01", user.get("vendorId").asText());
        assertFalse(user.has("sponsorId"), "absent optional fields are omitted, never null");
        assertFalse(user.has("avatarUrl"), "absent optional fields are omitted, never null");
    }

    @Test
    void demoLogin_staff_returnsStaffIdClaim() throws Exception {
        // Given / Arrange
        final String body = "{\"userId\":\"u-staff\"}";

        // When / Act
        final MvcResult result = mvc.perform(
                        post(LOGIN).contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn();

        // Then / Assert
        final JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        final Jwt jwt = jwtDecoder.decode(json.get("token").asText());
        assertEquals("staff", jwt.getClaimAsString(TokenClaims.ROLE));
        assertEquals("st-e1-01", jwt.getClaimAsString(TokenClaims.STAFF_ID));
        assertFalse(jwt.hasClaim(TokenClaims.VENDOR_ID));
    }

    @Test
    void demoLogin_unknownUser_returns404() throws Exception {
        // Given / Arrange
        final String body = "{\"userId\":\"u-nobody\"}";

        // When / Act
        final ResultActions result =
                mvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON).content(body));

        // Then / Assert
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Không tìm thấy người dùng"));
    }

    @Test
    void demoLogin_vendorWithoutLinkedVendor_returns403() throws Exception {
        // Given / Arrange
        users.save(
                new AppUser("u-unlinked", "Chưa liên kết", "x@example.vn", Role.VENDOR, null, null, null, null, null));
        final String body = "{\"userId\":\"u-unlinked\"}";

        // When / Act
        final ResultActions result =
                mvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON).content(body));

        // Then / Assert
        result.andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.detail").value("Tài khoản chưa được liên kết hồ sơ"))
                .andExpect(jsonPath("$.token").doesNotExist());
    }

    @Test
    void demoLogin_blankUserId_returns400() throws Exception {
        // Given / Arrange
        final String body = "{\"userId\":\"  \"}";

        // When / Act
        final ResultActions result =
                mvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON).content(body));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Dữ liệu không hợp lệ"))
                .andExpect(jsonPath("$.errors.userId").exists());
    }

    @Test
    void demoUsers_anonymous_listsLinkedUsersWithoutContactOrProfileIds() throws Exception {
        // Given / Arrange
        users.save(
                new AppUser("u-unlinked", "Chưa liên kết", "x@example.vn", Role.VENDOR, null, null, null, null, null));
        final Set<String> allowed = Set.of("id", "name", "role", "avatarUrl");

        // When / Act
        final MvcResult result = mvc.perform(get("/api/v1/auth/demo-users")).andReturn();

        // Then / Assert
        assertEquals(200, result.getResponse().getStatus());
        final JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        final List<String> ids = new ArrayList<>();
        json.forEach(u -> {
            ids.add(u.get("id").asText());
            u.fieldNames().forEachRemaining(f -> assertTrue(allowed.contains(f), "unexpected field " + f));
        });
        assertEquals(
                Set.of("u-admin", "u-organizer", "u-staff", "u-attendee", "u-sponsor", "u-vendor"), Set.copyOf(ids));
        assertEquals(6, ids.size());
    }
}
