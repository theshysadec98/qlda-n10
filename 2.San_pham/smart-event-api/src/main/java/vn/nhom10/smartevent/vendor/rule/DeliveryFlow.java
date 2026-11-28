package vn.nhom10.smartevent.vendor.rule;

import java.util.Optional;
import vn.nhom10.smartevent.vendor.DeliveryStatus;

/** Delivery lifecycle ported from the FE {@code nextDeliveryStatus}: scheduled, in transit, delivered, installed. */
public final class DeliveryFlow {

    private DeliveryFlow() {}

    /**
     * The only status a delivery may advance to.
     *
     * @param status current status
     * @return next status, empty once installed
     */
    public static Optional<DeliveryStatus> next(DeliveryStatus status) {
        return switch (status) {
            case SCHEDULED -> Optional.of(DeliveryStatus.IN_TRANSIT);
            case IN_TRANSIT -> Optional.of(DeliveryStatus.DELIVERED);
            case DELIVERED -> Optional.of(DeliveryStatus.INSTALLED);
            case INSTALLED -> Optional.empty();
        };
    }

    /**
     * Whether {@code from -> to} is the single allowed step.
     *
     * @param from current status
     * @param to requested status
     * @return true when {@code to} is the next status
     */
    public static boolean canAdvance(DeliveryStatus from, DeliveryStatus to) {
        return next(from).filter(n -> n == to).isPresent();
    }
}
