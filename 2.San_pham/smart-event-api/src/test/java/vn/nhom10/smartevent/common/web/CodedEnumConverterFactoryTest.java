package vn.nhom10.smartevent.common.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.core.convert.ConversionFailedException;
import org.springframework.format.support.DefaultFormattingConversionService;
import vn.nhom10.smartevent.event.EventStatus;
import vn.nhom10.smartevent.event.TaskStatus;

class CodedEnumConverterFactoryTest {

    private static DefaultFormattingConversionService conversionService() {
        final DefaultFormattingConversionService service = new DefaultFormattingConversionService();
        service.addConverterFactory(new CodedEnumConverterFactory());
        return service;
    }

    @Test
    void convert_lowerCaseCode_returnsMatchingConstant() {
        // Given / Arrange
        final DefaultFormattingConversionService service = conversionService();

        // When / Act
        final EventStatus status = service.convert("published", EventStatus.class);

        // Then / Assert
        assertEquals(EventStatus.PUBLISHED, status);
    }

    @Test
    void convert_codeOfAnotherCodedEnumType_returnsThatTypesConstant() {
        // Given / Arrange
        final DefaultFormattingConversionService service = conversionService();

        // When / Act
        final TaskStatus status = service.convert("review", TaskStatus.class);

        // Then / Assert
        assertEquals(TaskStatus.REVIEW, status);
    }

    @Test
    void convert_emptyString_returnsNullLikeAnAbsentFilter() {
        // Given / Arrange
        final DefaultFormattingConversionService service = conversionService();

        // When / Act
        final EventStatus status = service.convert("", EventStatus.class);

        // Then / Assert
        assertNull(status);
    }

    @Test
    void convert_unknownCode_throwsConversionFailedWithIllegalArgumentCause() {
        // Given / Arrange
        final DefaultFormattingConversionService service = conversionService();

        // When / Act
        final ConversionFailedException ex =
                assertThrows(ConversionFailedException.class, () -> service.convert("archived", EventStatus.class));

        // Then / Assert
        assertTrue(ex.getCause() instanceof IllegalArgumentException);
    }

    /**
     * The converter itself only knows codes. Spring MVC binding then falls back to the constant name after this
     * failure, so {@code ?status=PUBLISHED} is still accepted end-to-end (pinned in {@code EventApiIT}).
     */
    @Test
    void convert_constantNameInsteadOfCode_isRejectedByTheConverter() {
        // Given / Arrange
        final DefaultFormattingConversionService service = conversionService();

        // When / Act
        final ConversionFailedException ex =
                assertThrows(ConversionFailedException.class, () -> service.convert("PUBLISHED", EventStatus.class));

        // Then / Assert
        assertTrue(ex.getCause() instanceof IllegalArgumentException);
    }
}
