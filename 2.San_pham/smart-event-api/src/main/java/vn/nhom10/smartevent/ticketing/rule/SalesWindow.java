package vn.nhom10.smartevent.ticketing.rule;

import java.time.Instant;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.ticketing.TicketType;

/** Sales window and stock rules ported from the FE mock {@code orders.ts}. */
public final class SalesWindow {

    private SalesWindow() {}

    /**
     * Ensures the ticket type is on sale at {@code now}; both boundaries are inclusive, as in the mock.
     *
     * @param type ticket type
     * @param now current instant
     * @throws ApiException CONFLICT before the start or after the end
     */
    public static void check(TicketType type, Instant now) {
        check(type.getSalesStart(), type.getSalesEnd(), now);
    }

    /**
     * Same as {@link #check(TicketType, Instant)} for raw bounds (projections).
     *
     * @param salesStart inclusive start
     * @param salesEnd inclusive end
     * @param now current instant
     * @throws ApiException CONFLICT when outside the window
     */
    public static void check(Instant salesStart, Instant salesEnd, Instant now) {
        if (now.isBefore(salesStart)) {
            throw new ApiException(ErrorCode.CONFLICT, Constants.Messages.NOT_YET_ON_SALE);
        }
        if (now.isAfter(salesEnd)) {
            throw new ApiException(ErrorCode.CONFLICT, Constants.Messages.SALES_CLOSED);
        }
    }

    /**
     * Ensures {@code sold + qty} stays within {@code quota}.
     *
     * @param quota total quota
     * @param sold already sold
     * @param qty requested quantity (summed over all lines of the same type)
     * @throws ApiException CONFLICT when exceeding the quota
     */
    public static void checkStock(int quota, int sold, int qty) {
        if (sold + qty > quota) {
            throw new ApiException(ErrorCode.CONFLICT, Constants.Messages.SOLD_OUT);
        }
    }
}
