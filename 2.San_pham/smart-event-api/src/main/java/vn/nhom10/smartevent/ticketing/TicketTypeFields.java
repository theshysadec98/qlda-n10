package vn.nhom10.smartevent.ticketing;

import java.time.Instant;

/** Columns of a ticket type, shared by the entity and list projections. */
public interface TicketTypeFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the name. */
    String getName();

    /** Returns the price in VND. */
    long getPrice();

    /** Returns the quota. */
    int getQuota();

    /** Returns the number sold. */
    int getSold();

    /** Returns the inclusive sales start. */
    Instant getSalesStart();

    /** Returns the inclusive sales end. */
    Instant getSalesEnd();
}
