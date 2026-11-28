package vn.nhom10.smartevent.common.persistence;

/** Projection of one element of a child collection together with the id of its owner. */
public interface OwnedValueRow {

    /** Returns the owner entity id. */
    String getOwnerId();

    /** Returns the collection element value. */
    String getValue();
}
