package vn.nhom10.smartevent.budget;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.budget.dto.BudgetItemRequest;
import vn.nhom10.smartevent.budget.dto.BudgetItemResponse;
import vn.nhom10.smartevent.budget.dto.IncomeResponse;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;

/** {@code /budget-items} and {@code /incomes}: organizer only (the FE budget page and organizer dashboard). */
@RestController
@RequestMapping(Constants.API_PREFIX)
public class BudgetController {

    private final BudgetService budgetService;

    /**
     * Creates the controller.
     *
     * @param budgetService budget lines and incomes
     */
    public BudgetController(BudgetService budgetService) {
        this.budgetService = budgetService;
    }

    /**
     * {@code GET /budget-items?eventId=}.
     *
     * @param eventId optional event filter
     * @return budget lines
     */
    @GetMapping("/budget-items")
    @PreAuthorize(Policies.BUDGET_VIEW)
    public List<BudgetItemResponse> items(@RequestParam(required = false) String eventId) {
        return budgetService.list(eventId);
    }

    /**
     * {@code GET /budget-items/{id}}.
     *
     * @param id line id
     * @return the line; 404 when unknown
     */
    @GetMapping("/budget-items/{id}")
    @PreAuthorize(Policies.BUDGET_VIEW)
    public BudgetItemResponse item(@PathVariable String id) {
        return budgetService.get(id);
    }

    /**
     * {@code GET /incomes?eventId=}.
     *
     * @param eventId optional event filter
     * @return income entries
     */
    @GetMapping("/incomes")
    @PreAuthorize(Policies.BUDGET_VIEW)
    public List<IncomeResponse> incomes(@RequestParam(required = false) String eventId) {
        return budgetService.incomes(eventId);
    }

    /**
     * {@code PUT /budget-items}: creates the line when {@code id} is absent, otherwise replaces it.
     *
     * @param request line to store
     * @param user caller (actor)
     * @return the stored line; 404 for an unknown id or event
     */
    @PutMapping("/budget-items")
    @PreAuthorize(Policies.BUDGET_MANAGE)
    public BudgetItemResponse upsert(@Valid @RequestBody BudgetItemRequest request, CurrentUser user) {
        return budgetService.upsert(request, user.id());
    }
}
