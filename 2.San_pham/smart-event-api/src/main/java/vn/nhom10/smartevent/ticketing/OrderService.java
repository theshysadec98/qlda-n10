package vn.nhom10.smartevent.ticketing;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.ticketing.PurchaseOrderRepository.OrderItemRow;
import vn.nhom10.smartevent.ticketing.PurchaseOrderRepository.OrderRow;
import vn.nhom10.smartevent.ticketing.dto.OrderItemResponse;
import vn.nhom10.smartevent.ticketing.dto.OrderResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketingMapper;

/** Order reads (FE {@code api.orders.list/get}); purchases live in {@link PurchaseService}. */
@Service
@Transactional(readOnly = true)
public class OrderService {

    private final PurchaseOrderRepository orders;

    /**
     * Creates the service.
     *
     * @param orders order repository
     */
    public OrderService(PurchaseOrderRepository orders) {
        this.orders = orders;
    }

    /**
     * Lists orders with their lines (two queries whatever the number of orders).
     *
     * @param eventId event filter, {@code null} for all
     * @param attendeeId attendee filter (forced to the caller's own id for attendees), {@code null} for all
     * @return orders, newest first
     */
    public List<OrderResponse> list(@Nullable String eventId, @Nullable String attendeeId) {
        final List<OrderRow> rows = orders.findRows(eventId, attendeeId);
        if (rows.isEmpty()) {
            return Collections.emptyList();
        }
        final Map<String, List<OrderItemResponse>> itemsByOrder =
                orders.findItems(rows.stream().map(OrderRow::getId).toList()).stream()
                        .collect(Collectors.groupingBy(
                                OrderItemRow::getOrderId,
                                Collectors.mapping(
                                        item -> new OrderItemResponse(
                                                item.getTicketTypeId(), item.getQty(), item.getUnitPrice()),
                                        Collectors.toList())));
        return rows.stream()
                .map(row -> TicketingMapper.toResponse(
                        row, itemsByOrder.getOrDefault(row.getId(), Collections.emptyList())))
                .toList();
    }

    /**
     * Returns one order.
     *
     * @param id order id
     * @param scopeAttendeeId the caller's own attendee id when the caller is an attendee, otherwise {@code null}
     * @return the order
     * @throws ApiException 404 {@code "Không tìm thấy đơn hàng"} when unknown or another attendee's order
     */
    public OrderResponse get(String id, @Nullable String scopeAttendeeId) {
        return orders.findById(id)
                .filter(order -> scopeAttendeeId == null || scopeAttendeeId.equals(order.getAttendeeId()))
                .map(TicketingMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.ORDER));
    }
}
