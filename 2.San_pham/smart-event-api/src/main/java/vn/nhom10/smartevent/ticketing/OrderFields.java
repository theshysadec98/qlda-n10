package vn.nhom10.smartevent.ticketing;

import java.time.Instant;

/** Scalar columns of an order, shared by the entity and list projections (lines are loaded separately). */
public interface OrderFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the attendee id. */
    String getAttendeeId();

    /** Returns the discount code applied, or null. */
    String getDiscountCode();

    /** Returns the total in VND. */
    long getTotal();

    /** Returns the status. */
    OrderStatus getStatus();

    /** Returns the creation time. */
    Instant getCreatedAt();
}
