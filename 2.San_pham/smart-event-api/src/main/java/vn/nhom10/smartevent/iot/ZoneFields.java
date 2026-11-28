package vn.nhom10.smartevent.iot;

/** Columns of a floor-plan zone, shared by the entity and list projections. */
public interface ZoneFields {

    /** Returns the id. */
    String getId();

    /** Returns the event id. */
    String getEventId();

    /** Returns the name. */
    String getName();

    /** Returns the capacity (people). */
    int getCapacity();

    /** Returns the left edge (percent). */
    double getX();

    /** Returns the top edge (percent). */
    double getY();

    /** Returns the width (percent). */
    double getW();

    /** Returns the height (percent). */
    double getH();
}
