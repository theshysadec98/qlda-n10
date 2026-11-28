package vn.nhom10.smartevent.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static vn.nhom10.smartevent.support.TestUsers.bearer;

import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.JwtService;
import vn.nhom10.smartevent.support.FixedClockConfig;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;
import vn.nhom10.smartevent.support.TestUsers;

/** Reset is locked to admin/organizer ({@code admin:manage} or {@code events:manage}). */
@AutoConfigureMockMvc
@ActiveProfiles("demo")
@Import(FixedClockConfig.class)
class SystemControllerIT extends PostgresIntegrationTest {

    private static final String RESET = "/api/v1/system/reset";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private DemoDataLoader loader;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private JwtService jwtService;

    @AfterEach
    void cleanUp() {
        loader.clear();
    }

    @Test
    void reset_reloadsTheSeedForTodayAndReturnsNoContent() throws Exception {
        // Given / Arrange
        loader.load(LocalDate.of(2000, 1, 1), FixedClockConfig.NOW);

        // When / Act
        mvc.perform(post(RESET).with(bearer(jwtService, TestUsers.ORGANIZER))).andExpect(status().isNoContent());

        // Then / Assert
        assertEquals(LocalDate.of(2027, 3, 5), loader.seededOn().orElseThrow());
        assertEquals(300, jdbc.queryForObject("select count(*) from attendee where event_id = 'e1'", Integer.class));
    }

    @Test
    void reset_admin_returnsNoContent() throws Exception {
        // Given / Arrange
        final CurrentUser admin = TestUsers.ADMIN;

        // When / Act
        final ResultActions result = mvc.perform(post(RESET).with(bearer(jwtService, admin)));

        // Then / Assert
        result.andExpect(status().isNoContent());
    }

    @Test
    void reset_vendor_returns403AndKeepsData() throws Exception {
        // Given / Arrange
        loader.load(LocalDate.of(2000, 1, 1), FixedClockConfig.NOW);

        // When / Act
        final ResultActions result = mvc.perform(post(RESET).with(bearer(jwtService, TestUsers.VENDOR)));

        // Then / Assert
        result.andExpect(status().isForbidden());
        assertEquals(LocalDate.of(2000, 1, 1), loader.seededOn().orElseThrow());
    }

    @Test
    void reset_withoutToken_returns401() throws Exception {
        // Given / Arrange
        final String path = RESET;

        // When / Act
        final ResultActions result = mvc.perform(post(path));

        // Then / Assert
        result.andExpect(status().isUnauthorized());
    }
}
