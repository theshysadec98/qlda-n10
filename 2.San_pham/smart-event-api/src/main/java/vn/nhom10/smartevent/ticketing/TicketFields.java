package vn.nhom10.smartevent.ticketing;

/** Columns of a ticket, shared by the entity and list projections. */
public interface TicketFields {

    /** Returns the id. */
    String getId();

    /** Returns the code. */
    String getCode();

    /** Returns the event id. */
    String getEventId();

    /** Returns the ticket type id. */
    String getTicketTypeId();

    /** Returns the attendee id. */
    String getAttendeeId();

    /** Returns the order id. */
    String getOrderId();

    /** Returns the status. */
    TicketStatus getStatus();

    /** Returns the NFC uid, or null. */
    String getNfcUid();
}
