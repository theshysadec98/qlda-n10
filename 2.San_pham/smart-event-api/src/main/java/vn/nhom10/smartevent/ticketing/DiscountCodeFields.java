package vn.nhom10.smartevent.ticketing;

/** Columns of a discount code, shared by the entity and list projections. */
public interface DiscountCodeFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the code text. */
    String getCode();

    /** Returns the percentage off. */
    double getPercent();

    /** Returns the usage limit. */
    int getUsageLimit();

    /** Returns the uses so far. */
    int getUsed();
}
