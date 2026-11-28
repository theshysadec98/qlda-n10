package vn.nhom10.smartevent.ticketing;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.ticketing.dto.OrderResponse;
import vn.nhom10.smartevent.ticketing.dto.PurchaseRequest;
import vn.nhom10.smartevent.ticketing.dto.PurchaseResponse;

/**
 * {@code /orders}. Attendees only see their own orders and may only buy for themselves (403 otherwise); the
 * organizer may buy for any attendee.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class OrderController {

    private final OrderService orderService;
    private final PurchaseService purchaseService;

    /**
     * Creates the controller.
     *
     * @param orderService order reads
     * @param purchaseService purchases
     */
    public OrderController(OrderService orderService, PurchaseService purchaseService) {
        this.orderService = orderService;
        this.purchaseService = purchaseService;
    }

    /**
     * {@code GET /orders?eventId=&attendeeId=}.
     *
     * @param eventId optional event filter
     * @param attendeeId optional attendee filter (ignored for attendees: always their own)
     * @param user caller
     * @return orders, newest first
     */
    @GetMapping("/orders")
    @PreAuthorize(Policies.ORDERS_READ)
    public List<OrderResponse> list(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String attendeeId,
            CurrentUser user) {
        return orderService.list(eventId, Scope.attendeeId(user, attendeeId));
    }

    /**
     * {@code GET /orders/{id}}.
     *
     * @param id order id
     * @param user caller
     * @return the order; 404 when unknown or (for an attendee) not its own
     */
    @GetMapping("/orders/{id}")
    @PreAuthorize(Policies.ORDERS_READ)
    public OrderResponse get(@PathVariable String id, CurrentUser user) {
        return orderService.get(id, Scope.attendeeId(user, null));
    }

    /**
     * {@code POST /orders/purchase} → {@code {order, tickets}}, status 201.
     *
     * @param request validated body
     * @param user caller (audit actor; attendee ownership)
     * @return the paid order and its tickets
     */
    @PostMapping("/orders/purchase")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Policies.PURCHASE)
    public PurchaseResponse purchase(@Valid @RequestBody PurchaseRequest request, CurrentUser user) {
        return purchaseService.purchase(request, user.id(), Scope.attendeeId(user, null));
    }
}
