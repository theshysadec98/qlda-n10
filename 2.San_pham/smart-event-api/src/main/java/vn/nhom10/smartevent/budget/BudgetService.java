package vn.nhom10.smartevent.budget;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.budget.dto.BudgetItemRequest;
import vn.nhom10.smartevent.budget.dto.BudgetItemResponse;
import vn.nhom10.smartevent.budget.dto.BudgetMapper;
import vn.nhom10.smartevent.budget.dto.IncomeResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;

/** Budget lines and incomes (FE {@code api.budget}, mock {@code budget.ts}). */
@Service
@Transactional(readOnly = true)
public class BudgetService {

    private final BudgetItemRepository items;
    private final IncomeRepository incomes;
    private final EventRepository events;
    private final AuditService audit;
    private final IdGenerator ids;

    /**
     * Creates the service.
     *
     * @param items budget line repository
     * @param incomes income repository
     * @param events event repository (a line must belong to an existing event)
     * @param audit audit trail
     * @param ids id generator
     */
    public BudgetService(
            BudgetItemRepository items,
            IncomeRepository incomes,
            EventRepository events,
            AuditService audit,
            IdGenerator ids) {
        this.items = items;
        this.incomes = incomes;
        this.events = events;
        this.audit = audit;
        this.ids = ids;
    }

    /**
     * Lists budget lines.
     *
     * @param eventId event filter, {@code null} for all
     * @return lines ordered by category, name, id
     */
    public List<BudgetItemResponse> list(@Nullable String eventId) {
        return items.findRows(eventId).stream().map(BudgetMapper::toResponse).toList();
    }

    /**
     * Returns one budget line.
     *
     * @param id line id
     * @return the line
     * @throws ApiException 404 {@code "Không tìm thấy khoản ngân sách"} when unknown
     */
    public BudgetItemResponse get(String id) {
        return items.findById(id)
                .map(BudgetMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.BUDGET_ITEM));
    }

    /**
     * Lists income entries.
     *
     * @param eventId event filter, {@code null} for all
     * @return incomes ordered by id
     */
    public List<IncomeResponse> incomes(@Nullable String eventId) {
        return incomes.findRows(eventId, null).stream()
                .map(BudgetMapper::toResponse)
                .toList();
    }

    /**
     * Creates a budget line (no id) or replaces an existing one (id given), then audits
     * {@code Thêm khoản ngân sách} (target = name) or {@code Cập nhật khoản ngân sách} (target = id).
     *
     * @param request line to store
     * @param actorId acting user (audit)
     * @return the stored line
     * @throws ApiException 404 {@code "Không tìm thấy khoản ngân sách"} for an unknown id or
     *     {@code "Không tìm thấy sự kiện"} for an unknown event
     */
    @Transactional
    public BudgetItemResponse upsert(BudgetItemRequest request, String actorId) {
        if (!events.existsById(request.eventId())) {
            throw ApiException.notFound(Constants.Labels.EVENT);
        }
        if (request.id() == null) {
            final BudgetItem created = items.save(new BudgetItem(
                    ids.next(Constants.IdPrefixes.BUDGET_ITEM),
                    request.eventId(),
                    request.category(),
                    request.name(),
                    request.planned(),
                    request.actual()));
            audit.record(actorId, AuditActions.BUDGET_CREATE, created.getName());
            return BudgetMapper.toResponse(created);
        }
        final BudgetItem existing =
                items.findById(request.id()).orElseThrow(() -> ApiException.notFound(Constants.Labels.BUDGET_ITEM));
        existing.setEventId(request.eventId());
        existing.setCategory(request.category());
        existing.setName(request.name());
        existing.setPlanned(request.planned());
        existing.setActual(request.actual());
        audit.record(actorId, AuditActions.BUDGET_UPDATE, existing.getId());
        return BudgetMapper.toResponse(existing);
    }
}
