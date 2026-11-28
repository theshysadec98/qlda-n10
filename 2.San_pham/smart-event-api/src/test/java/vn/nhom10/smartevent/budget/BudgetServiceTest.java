package vn.nhom10.smartevent.budget;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.budget.dto.BudgetItemRequest;
import vn.nhom10.smartevent.budget.dto.BudgetItemResponse;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.event.EventRepository;

@ExtendWith(MockitoExtension.class)
class BudgetServiceTest {

    private static final String ACTOR = "u-organizer";

    @Mock
    private BudgetItemRepository items;

    @Mock
    private IncomeRepository incomes;

    @Mock
    private EventRepository events;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private BudgetService service;

    @BeforeEach
    void setUp() {
        service = new BudgetService(items, incomes, events, audit, ids);
    }

    private static BudgetItemRequest request(String id) {
        return new BudgetItemRequest(id, "e1", BudgetCategory.VENUE, "Thuê phòng", 100L, 50L);
    }

    private void assertNothingWritten() {
        verify(items, never()).save(any(BudgetItem.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void upsert_unknownEvent_throwsNotFoundAndWritesNothing() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(false);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsert(request(null), ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy sự kiện", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void upsert_unknownId_throwsNotFoundInsteadOfCreating() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(items.findById("bi-nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.upsert(request("bi-nope"), ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy khoản ngân sách", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void upsert_withoutId_createsAndAuditsTheNameWithTheMockLabel() {
        // Given / Arrange
        when(events.existsById("e1")).thenReturn(true);
        when(ids.next("bi")).thenReturn("bi-1");
        when(items.save(any(BudgetItem.class))).thenAnswer(call -> call.getArgument(0));

        // When / Act
        final BudgetItemResponse response = service.upsert(request(null), ACTOR);

        // Then / Assert
        assertEquals("bi-1", response.id());
        assertEquals(100L, response.planned());
        verify(audit).record(ACTOR, AuditActions.BUDGET_CREATE, "Thuê phòng");
    }

    @Test
    void upsert_withId_replacesEveryFieldAndAuditsTheIdWithoutSaving() {
        // Given / Arrange
        final BudgetItem existing = new BudgetItem("bi-1", "e1", BudgetCategory.AV, "Cũ", 1L, 2L);
        when(events.existsById("e1")).thenReturn(true);
        when(items.findById("bi-1")).thenReturn(Optional.of(existing));

        // When / Act
        final BudgetItemResponse response = service.upsert(request("bi-1"), ACTOR);

        // Then / Assert
        assertEquals(BudgetCategory.VENUE, response.category());
        assertEquals("Thuê phòng", existing.getName());
        assertEquals(50L, existing.getActual());
        verify(items, never()).save(any(BudgetItem.class));
        verify(audit).record(ACTOR, AuditActions.BUDGET_UPDATE, "bi-1");
    }
}
