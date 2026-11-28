package vn.nhom10.smartevent;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import vn.nhom10.smartevent.support.PostgresIntegrationTest;

@AutoConfigureMockMvc
class ApplicationSmokeIT extends PostgresIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void actuatorHealth_contextStartedWithMigratedDatabase_returnsUp() throws Exception {
        // Given / Arrange
        final String healthPath = "/actuator/health";

        // When / Act
        final ResultActions result = mockMvc.perform(get(healthPath));

        // Then / Assert
        result.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("UP"));
    }
}
