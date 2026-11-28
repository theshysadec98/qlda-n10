package vn.nhom10.smartevent.budget;

/** Columns of a budget line, shared by the entity and list projections. */
public interface BudgetItemFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the category. */
    BudgetCategory getCategory();

    /** Returns the name. */
    String getName();

    /** Returns the planned amount (VND). */
    long getPlanned();

    /** Returns the actual amount (VND). */
    long getActual();
}
