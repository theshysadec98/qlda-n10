package vn.nhom10.smartevent.staff;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.common.id.IdGenerator;
import vn.nhom10.smartevent.iot.ZoneRepository;
import vn.nhom10.smartevent.staff.dto.ShiftRequest;
import vn.nhom10.smartevent.staff.dto.ShiftResponse;

@ExtendWith(MockitoExtension.class)
class StaffServiceTest {

    private static final Instant START = Instant.parse("2027-03-05T01:00:00Z");
    private static final Instant END = Instant.parse("2027-03-05T05:00:00Z");
    private static final String ACTOR = "u-organizer";

    @Mock
    private StaffRepository staff;

    @Mock
    private ShiftRepository shifts;

    @Mock
    private ZoneRepository zones;

    @Mock
    private AuditService audit;

    @Mock
    private IdGenerator ids;

    private StaffService service;

    @BeforeEach
    void setUp() {
        service = new StaffService(staff, shifts, zones, audit, ids);
    }

    private void assertNothingWritten() {
        verify(shifts, never()).save(any(Shift.class));
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void assignShift_unknownStaff_throwsNotFoundFirst() {
        // Given / Arrange
        when(staff.existsById("nope")).thenReturn(false);
        final ShiftRequest request = new ShiftRequest("nope", "nope", END, START);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.assignShift(request, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy nhân sự", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void assignShift_unknownZone_throwsNotFound() {
        // Given / Arrange
        when(staff.existsById("st-e1-01")).thenReturn(true);
        when(zones.existsById("nope")).thenReturn(false);
        final ShiftRequest request = new ShiftRequest("st-e1-01", "nope", START, END);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.assignShift(request, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy khu vực", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void assignShift_endEqualToStart_throwsValidation() {
        // Given / Arrange
        when(staff.existsById("st-e1-01")).thenReturn(true);
        when(zones.existsById("z-e1-01")).thenReturn(true);
        final ShiftRequest request = new ShiftRequest("st-e1-01", "z-e1-01", START, START);

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.assignShift(request, ACTOR));

        // Then / Assert
        assertEquals(ErrorCode.VALIDATION, ex.getCode());
        assertEquals("Giờ kết thúc phải sau giờ bắt đầu", ex.getDetail());
        assertNothingWritten();
    }

    @Test
    void assignShift_valid_savesUnattendedShiftAndAuditsItsId() {
        // Given / Arrange
        when(staff.existsById("st-e1-01")).thenReturn(true);
        when(zones.existsById("z-e1-01")).thenReturn(true);
        when(ids.next("sh")).thenReturn("sh-1");
        when(shifts.save(any(Shift.class))).thenAnswer(invocation -> invocation.getArgument(0));
        final ShiftRequest request = new ShiftRequest("st-e1-01", "z-e1-01", START, END);

        // When / Act
        final ShiftResponse response = service.assignShift(request, ACTOR);

        // Then / Assert
        assertEquals("sh-1", response.id());
        assertEquals(START, response.startAt());
        assertEquals(END, response.endAt());
        assertNull(response.attendedAt());
        verify(audit).record(ACTOR, AuditActions.SHIFT_ASSIGN, "sh-1");
    }

    @Test
    void get_unknownStaff_throwsNotFound() {
        // Given / Arrange
        when(staff.findById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get("nope"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy nhân sự", ex.getDetail());
    }
}
