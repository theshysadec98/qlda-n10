package vn.nhom10.smartevent.vendor.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Optional;
import org.junit.jupiter.api.Test;
import vn.nhom10.smartevent.vendor.DeliveryStatus;

class DeliveryFlowTest {

    @Test
    void next_walksTheWholeChain() {
        // Given / Arrange
        final DeliveryStatus start = DeliveryStatus.SCHEDULED;

        // When / Act
        final Optional<DeliveryStatus> afterScheduled = DeliveryFlow.next(start);
        final Optional<DeliveryStatus> afterTransit = DeliveryFlow.next(DeliveryStatus.IN_TRANSIT);
        final Optional<DeliveryStatus> afterDelivered = DeliveryFlow.next(DeliveryStatus.DELIVERED);

        // Then / Assert
        assertEquals(Optional.of(DeliveryStatus.IN_TRANSIT), afterScheduled);
        assertEquals(Optional.of(DeliveryStatus.DELIVERED), afterTransit);
        assertEquals(Optional.of(DeliveryStatus.INSTALLED), afterDelivered);
    }

    @Test
    void next_installed_isEmpty() {
        // Given / Arrange
        final DeliveryStatus last = DeliveryStatus.INSTALLED;

        // When / Act
        final Optional<DeliveryStatus> result = DeliveryFlow.next(last);

        // Then / Assert
        assertTrue(result.isEmpty());
    }

    @Test
    void canAdvance_onlyToTheNextStatus() {
        // Given / Arrange
        final DeliveryStatus from = DeliveryStatus.SCHEDULED;

        // When / Act
        final boolean toNext = DeliveryFlow.canAdvance(from, DeliveryStatus.IN_TRANSIT);
        final boolean skipping = DeliveryFlow.canAdvance(from, DeliveryStatus.DELIVERED);
        final boolean backwards = DeliveryFlow.canAdvance(DeliveryStatus.INSTALLED, from);

        // Then / Assert
        assertTrue(toNext);
        assertFalse(skipping);
        assertFalse(backwards);
    }
}
