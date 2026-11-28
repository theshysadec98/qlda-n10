package vn.nhom10.smartevent.budget;

/** Columns of an income entry, shared by the entity and list projections. */
public interface IncomeFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the source. */
    IncomeSource getSource();

    /** Returns the amount (VND). */
    long getAmount();

    /** Returns the note. */
    String getNote();
}
