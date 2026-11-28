package vn.nhom10.smartevent.common.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import vn.nhom10.smartevent.ticketing.TicketStatus;
import vn.nhom10.smartevent.ticketing.TicketStatusConverter;

class CodeEnumConverterTest {

    private final TicketStatusConverter converter = new TicketStatusConverter();

    @ParameterizedTest
    @EnumSource(TicketStatus.class)
    void roundTrip_everyStatus_returnsSameConstant(TicketStatus status) {
        // Given / Arrange
        final String column = converter.convertToDatabaseColumn(status);

        // When / Act
        final TicketStatus restored = converter.convertToEntityAttribute(column);

        // Then / Assert
        assertEquals(status.code(), column);
        assertEquals(status, restored);
    }

    @Test
    void convertToDatabaseColumn_valid_returnsLowerCaseFrontendCode() {
        // Given / Arrange
        final TicketStatus status = TicketStatus.VALID;

        // When / Act
        final String column = converter.convertToDatabaseColumn(status);

        // Then / Assert
        assertEquals("valid", column);
    }

    @Test
    void convertToEntityAttribute_unknownCode_throwsWithCodeInMessage() {
        // Given / Arrange
        final String unknown = "expired";

        // When / Act
        final IllegalArgumentException ex =
                assertThrows(IllegalArgumentException.class, () -> converter.convertToEntityAttribute(unknown));

        // Then / Assert
        assertTrue(ex.getMessage().contains(unknown));
    }

    @Test
    void convert_null_returnsNull() {
        // Given / Arrange
        final TicketStatus nullStatus = null;

        // When / Act
        final String column = converter.convertToDatabaseColumn(nullStatus);
        final TicketStatus restored = converter.convertToEntityAttribute(null);

        // Then / Assert
        assertNull(column);
        assertNull(restored);
    }
}
