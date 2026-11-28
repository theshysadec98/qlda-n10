package vn.nhom10.smartevent.ticketing;

import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.attendee.AttendeeRepository;
import vn.nhom10.smartevent.budget.Income;
import vn.nhom10.smartevent.budget.IncomeRepository;
import vn.nhom10.smartevent.budget.IncomeSource;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;
import vn.nhom10.smartevent.ticketing.dto.PurchaseItem;
import vn.nhom10.smartevent.ticketing.dto.PurchaseRequest;
import vn.nhom10.smartevent.ticketing.dto.PurchaseResponse;
import vn.nhom10.smartevent.ticketing.dto.TicketingMapper;
import vn.nhom10.smartevent.ticketing.rule.PricingRules;
import vn.nhom10.smartevent.ticketing.rule.SalesWindow;

/**
 * Ticket purchase (FE {@code api.orders.purchase}), with the checks and effects of the mock {@code orders.ts}.
 *
 * <p>Status mapping (the mock only throws messages): invalid input is 400 ({@code Số lượng vé không hợp lệ},
 * {@code Mã giảm giá không hợp lệ}), unknown event/attendee/ticket type is 404, business state is 409
 * ({@code Chưa mở bán}, {@code Đã đóng bán}, {@code Hết vé}, {@code Mã giảm giá đã hết lượt sử dụng}), an attendee
 * buying for someone else is 403.
 *
 * <p>Concurrency: the ticket types are row-locked ({@code PESSIMISTIC_WRITE}, id order so buyers cannot deadlock)
 * before the stock check, and the discount row before its usage check; both stay locked until commit, so two
 * buyers of the last ticket serialize and the second one sees the updated {@code sold}.
 */
@Service
@Transactional(readOnly = true)
public class PurchaseService {

    private final EventRepository events;
    private final AttendeeRepository attendees;
    private final TicketTypeRepository ticketTypes;
    private final DiscountCodeRepository discountCodes;
    private final PurchaseOrderRepository orders;
    private final IncomeRepository incomes;
    private final TicketIssuer issuer;
    private final AuditService audit;
    private final IdGenerator ids;
    private final Clock clock;

    /**
     * Creates the service.
     *
     * @param events event repository
     * @param attendees attendee repository
     * @param ticketTypes ticket type repository (row locks)
     * @param discountCodes discount code repository (row locks)
     * @param orders order repository
     * @param incomes income repository (ticket income row)
     * @param issuer ticket issuer (codes)
     * @param audit audit trail
     * @param ids id generator
     * @param clock business clock (sales window, order time)
     */
    public PurchaseService(
            EventRepository events,
            AttendeeRepository attendees,
            TicketTypeRepository ticketTypes,
            DiscountCodeRepository discountCodes,
            PurchaseOrderRepository orders,
            IncomeRepository incomes,
            TicketIssuer issuer,
            AuditService audit,
            IdGenerator ids,
            Clock clock) {
        this.events = events;
        this.attendees = attendees;
        this.ticketTypes = ticketTypes;
        this.discountCodes = discountCodes;
        this.orders = orders;
        this.incomes = incomes;
        this.issuer = issuer;
        this.audit = audit;
        this.ids = ids;
        this.clock = clock;
    }

    /**
     * Buys tickets in one transaction: checks ownership, then (mock order) the event, the attendee and the line
     * quantities, locks the ticket types, checks the sales window and the
     * stock (quantities summed per type), resolves and locks the discount, prices the order with
     * {@link PricingRules}, then stores the order, its tickets (codes continuing the event's sequence), the new
     * {@code sold}/{@code used} counters, a {@code ticket} income row and the audit entry. Nothing is written when
     * any check fails.
     *
     * @param request validated body ({@code eventId}, {@code attendeeId} not blank)
     * @param actorId acting user, recorded in the audit log
     * @param ownAttendeeId the caller's own attendee id when the caller is an attendee, otherwise {@code null}
     * @return the order and the issued tickets
     * @throws ApiException 403 attendee buying for another attendee; 400 {@code Số lượng vé không hợp lệ} /
     *     {@code Mã giảm giá không hợp lệ}; 404 event, attendee (or attendee of another event), ticket type (or of
     *     another event); 409 {@code Chưa mở bán} / {@code Đã đóng bán} / {@code Hết vé} /
     *     {@code Mã giảm giá đã hết lượt sử dụng}
     */
    @Transactional
    public PurchaseResponse purchase(PurchaseRequest request, String actorId, @Nullable String ownAttendeeId) {
        if (ownAttendeeId != null && !ownAttendeeId.equals(request.attendeeId())) {
            throw new ApiException(ErrorCode.FORBIDDEN, Constants.Messages.FORBIDDEN);
        }
        if (!events.existsById(request.eventId())) {
            throw ApiException.notFound(Constants.Labels.EVENT);
        }
        if (!attendees.existsByIdAndEventId(request.attendeeId(), request.eventId())) {
            throw ApiException.notFound(Constants.Labels.ATTENDEE);
        }
        final List<PurchaseItem> items = validItems(request.items());
        final Map<String, TicketType> types = lockTypes(request.eventId(), items);
        final Instant now = clock.instant();
        items.forEach(item -> SalesWindow.check(types.get(item.ticketTypeId()), now));
        quantitiesByType(items).forEach((typeId, qty) -> {
            final TicketType type = types.get(typeId);
            SalesWindow.checkStock(type.getQuota(), type.getSold(), qty);
        });
        final Optional<DiscountCode> discount = lockDiscount(request.eventId(), request.discountCode());

        final List<OrderItem> lines = items.stream()
                .map(item -> new OrderItem(
                        item.ticketTypeId(),
                        item.qty(),
                        types.get(item.ticketTypeId()).getPrice()))
                .toList();
        final long total = PricingRules.total(
                lines.stream()
                        .map(l -> new PricingRules.Line(l.getUnitPrice(), l.getQty()))
                        .toList(),
                discount.map(PurchaseService::toRule));
        final PurchaseOrder order = orders.save(new PurchaseOrder(
                ids.next(Constants.IdPrefixes.ORDER),
                request.eventId(),
                request.attendeeId(),
                discount.map(DiscountCode::getCode).orElse(null),
                total,
                OrderStatus.PAID,
                now,
                lines));
        final List<Ticket> issued = issuer.issue(
                request.eventId(),
                request.attendeeId(),
                order.getId(),
                lines.stream()
                        .map(l -> new TicketIssuer.Line(l.getTicketTypeId(), l.getQty()))
                        .toList());
        quantitiesByType(items).forEach((typeId, qty) -> {
            final TicketType type = types.get(typeId);
            type.setSold(type.getSold() + qty);
        });
        discount.ifPresent(code -> code.setUsed(code.getUsed() + 1));
        incomes.save(new Income(
                ids.next(Constants.IdPrefixes.INCOME),
                request.eventId(),
                IncomeSource.TICKET,
                total,
                Constants.IncomeNotes.ORDER_PREFIX + order.getId()));
        audit.record(actorId, AuditActions.PURCHASE, request.attendeeId());
        return new PurchaseResponse(
                TicketingMapper.toResponse(order),
                issued.stream().map(TicketingMapper::toResponse).toList());
    }

    /** Lines must exist and each quantity be a positive integer; a missing ticket type id is an unknown type. */
    private static List<PurchaseItem> validItems(@Nullable List<PurchaseItem> items) {
        if (items == null
                || items.isEmpty()
                || items.stream().anyMatch(i -> i == null || i.qty() == null || i.qty() <= 0)) {
            throw new ApiException(ErrorCode.VALIDATION, Constants.Messages.INVALID_QUANTITY);
        }
        if (items.stream()
                .anyMatch(i -> i.ticketTypeId() == null || i.ticketTypeId().isBlank())) {
            throw ApiException.notFound(Constants.Labels.TICKET_TYPE);
        }
        return items;
    }

    /** Locks every requested type (one ordered query) and checks they all exist in the event. */
    private Map<String, TicketType> lockTypes(String eventId, List<PurchaseItem> items) {
        final List<String> typeIds =
                items.stream().map(PurchaseItem::ticketTypeId).distinct().toList();
        final Map<String, TicketType> types = ticketTypes.findAllForUpdateByIdIn(typeIds).stream()
                .filter(type -> eventId.equals(type.getEventId()))
                .collect(Collectors.toMap(TicketType::getId, Function.identity(), (first, ignored) -> first));
        if (types.size() != typeIds.size()) {
            throw ApiException.notFound(Constants.Labels.TICKET_TYPE);
        }
        return types;
    }

    /** Requested quantity per ticket type, in first-appearance order. */
    private static Map<String, Integer> quantitiesByType(List<PurchaseItem> items) {
        return items.stream()
                .collect(Collectors.toMap(
                        PurchaseItem::ticketTypeId, PurchaseItem::qty, Integer::sum, LinkedHashMap::new));
    }

    /** Locks the event's code matching the typed text and validates it with {@link PricingRules#resolveDiscount}. */
    private Optional<DiscountCode> lockDiscount(String eventId, @Nullable String typed) {
        if (typed == null || typed.isBlank()) {
            return Optional.empty();
        }
        final List<DiscountCode> locked = discountCodes.findAllForUpdateByEventIdAndLowerCode(
                eventId, typed.trim().toLowerCase(Locale.ROOT));
        final List<PricingRules.Discount> candidates =
                locked.stream().map(PurchaseService::toRule).toList();
        return PricingRules.resolveDiscount(typed, candidates)
                .flatMap(found -> locked.stream()
                        .filter(code -> Objects.equals(code.getCode(), found.code()))
                        .findFirst());
    }

    private static PricingRules.Discount toRule(DiscountCode code) {
        return new PricingRules.Discount(code.getCode(), code.getPercent(), code.getUsageLimit(), code.getUsed());
    }
}
