package vn.nhom10.smartevent.common.error;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new FakeController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void apiException_notFound_returns404ProblemDetailWithVietnameseDetail() throws Exception {
        // Given / Arrange
        final String path = "/fake/not-found";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.type").value("about:blank"))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Không tìm thấy vé"));
    }

    @Test
    void apiException_conflict_returns409ProblemDetail() throws Exception {
        // Given / Arrange
        final String path = "/fake/conflict";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail").value("Hết vé"));
    }

    @Test
    void apiException_withRowErrors_returns400WithErrorsProperty() throws Exception {
        // Given / Arrange
        final String path = "/fake/row-errors";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Dòng 2: họ tên hoặc email không hợp lệ"))
                .andExpect(jsonPath("$.errors.2").value("Dòng 2: họ tên hoặc email không hợp lệ"))
                .andExpect(jsonPath("$.errors.4").value("Dòng 4: họ tên hoặc email không hợp lệ"));
    }

    @Test
    void apiException_withoutRowErrors_hasNoErrorsProperty() throws Exception {
        // Given / Arrange
        final String path = "/fake/conflict";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isConflict()).andExpect(jsonPath("$.errors").doesNotExist());
    }

    @Test
    void methodArgumentNotValid_blankField_returns400WithFieldErrors() throws Exception {
        // Given / Arrange
        final String body = "{\"name\":\"\"}";

        // When / Act
        final ResultActions result = mockMvc.perform(
                post("/fake/validate").contentType(MediaType.APPLICATION_JSON).content(body));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.type").value("about:blank"))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Dữ liệu không hợp lệ"))
                .andExpect(jsonPath("$.errors.name").value("không được để trống"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"23505", "23503"})
    void dataIntegrityViolation_uniqueOrForeignKey_returns409WithConflictDetail(String sqlState) throws Exception {
        // Given / Arrange
        final String path = "/fake/integrity/" + sqlState;

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.detail").value("Dữ liệu bị trùng hoặc vi phạm ràng buộc"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"23502", "23514", "22001"})
    void dataIntegrityViolation_notNullCheckOrTooLong_returns500WithGenericDetail(String sqlState) throws Exception {
        // Given / Arrange
        final String path = "/fake/integrity/" + sqlState;

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("Đã xảy ra lỗi hệ thống, vui lòng thử lại sau"));
    }

    @Test
    void dataIntegrityViolation_withoutSqlCause_returns500() throws Exception {
        // Given / Arrange
        final String path = "/fake/integrity-no-cause";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isInternalServerError());
    }

    @Test
    void unexpectedException_returns500WithGenericDetailAndNoInternals() throws Exception {
        // Given / Arrange
        final String path = "/fake/boom";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.detail").value("Đã xảy ra lỗi hệ thống, vui lòng thử lại sau"))
                .andExpect(content().string(not(containsString("secret internal detail"))));
    }

    @Test
    void malformedJson_returns400WithInvalidBodyDetail() throws Exception {
        // Given / Arrange
        final String body = "{not json";

        // When / Act
        final ResultActions result = mockMvc.perform(
                post("/fake/validate").contentType(MediaType.APPLICATION_JSON).content(body));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Dữ liệu gửi lên không hợp lệ"));
    }

    @Test
    void accessDenied_fromMethodSecurity_returns403ProblemDetailNot500() throws Exception {
        // Given / Arrange
        final String path = "/fake/denied";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.detail").value("Bạn không có quyền thực hiện thao tác này"));
    }

    @Test
    void authenticationException_fromController_returns401ProblemDetailNot500() throws Exception {
        // Given / Arrange
        final String path = "/fake/unauthenticated";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.detail").value("Chưa đăng nhập hoặc phiên đã hết hạn"));
    }

    @Test
    void typeMismatch_unconvertibleQueryParam_returns400WithInvalidValueDetail() throws Exception {
        // Given / Arrange
        final String path = "/fake/typed?count=abc";

        // When / Act
        final ResultActions result = mockMvc.perform(get(path));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("Giá trị không hợp lệ: abc"));
    }

    @Test
    void typeMismatch_longValue_echoesOnlyFirst50Characters() throws Exception {
        // Given / Arrange
        final String value = "1".repeat(40) + "x".repeat(60);

        // When / Act
        final ResultActions result = mockMvc.perform(get("/fake/typed").param("count", value));

        // Then / Assert
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Giá trị không hợp lệ: " + "1".repeat(40) + "x".repeat(10)));
    }

    @Test
    void apiExceptionConstructor_nullCode_throwsNullPointerException() {
        // Given / Arrange
        final ErrorCode nullCode = null;

        // When / Act
        final NullPointerException thrown =
                assertThrows(NullPointerException.class, () -> new ApiException(nullCode, "x"));

        // Then / Assert
        assertEquals("code", thrown.getMessage());
    }

    /** Request body used only to trigger bean validation in this test. */
    record FakeRequest(
            @NotBlank(message = "không được để trống") String name) {}

    /** Controller stub that raises the exceptions under test. */
    @RestController
    static class FakeController {

        @GetMapping("/fake/not-found")
        String notFound() {
            throw ApiException.notFound("vé");
        }

        @GetMapping("/fake/row-errors")
        String rowErrors() {
            final Map<String, String> errors = new LinkedHashMap<>();
            errors.put("2", "Dòng 2: họ tên hoặc email không hợp lệ");
            errors.put("4", "Dòng 4: họ tên hoặc email không hợp lệ");
            throw new ApiException(ErrorCode.VALIDATION, errors.get("2"), errors);
        }

        @GetMapping("/fake/conflict")
        String conflict() {
            throw new ApiException(ErrorCode.CONFLICT, "Hết vé");
        }

        @GetMapping("/fake/integrity/{sqlState}")
        String integrity(@PathVariable String sqlState) {
            throw new DataIntegrityViolationException("constraint", new SQLException("db", sqlState));
        }

        @GetMapping("/fake/integrity-no-cause")
        String integrityNoCause() {
            throw new DataIntegrityViolationException("constraint");
        }

        @GetMapping("/fake/denied")
        String denied() {
            throw new AccessDeniedException("Access Denied");
        }

        @GetMapping("/fake/unauthenticated")
        String unauthenticated() {
            throw new AuthenticationCredentialsNotFoundException("no credentials");
        }

        @GetMapping("/fake/boom")
        String boom() {
            throw new IllegalStateException("secret internal detail");
        }

        @GetMapping("/fake/typed")
        String typed(@RequestParam int count) {
            return Integer.toString(count);
        }

        @PostMapping("/fake/validate")
        String validate(@Valid @RequestBody FakeRequest request) {
            return request.name();
        }
    }
}
