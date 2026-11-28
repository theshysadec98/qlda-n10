package vn.nhom10.smartevent.vendor;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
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
import vn.nhom10.smartevent.vendor.dto.VendorDeliveryResponse;

@ExtendWith(MockitoExtension.class)
class VendorServiceTest {

    private static final String ACTOR = "u-organizer";

    @Mock
    private VendorRepository vendors;

    @Mock
    private VendorContractRepository contracts;

    @Mock
    private VendorDeliveryRepository deliveries;

    @Mock
    private AuditService audit;

    private VendorService service;

    @BeforeEach
    void setUp() {
        service = new VendorService(vendors, contracts, deliveries, audit);
    }

    private static VendorDelivery delivery(DeliveryStatus status) {
        return new VendorDelivery("dl-1", "c-1", "Loa", Instant.parse("2027-03-01T01:00:00Z"), status);
    }

    private void assertRejected(ApiException ex, ErrorCode code, String detail) {
        assertEquals(code, ex.getCode());
        assertEquals(detail, ex.getDetail());
        verify(audit, never()).record(anyString(), anyString(), anyString());
    }

    @Test
    void updateDeliveryStatus_unknownDelivery_throwsNotFoundAndAuditsNothing() {
        // Given / Arrange
        when(deliveries.findForUpdateById("nope")).thenReturn(Optional.empty());

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class, () -> service.updateDeliveryStatus("nope", DeliveryStatus.IN_TRANSIT, null, ACTOR));

        // Then / Assert
        assertRejected(ex, ErrorCode.NOT_FOUND, "Không tìm thấy đợt giao hàng");
    }

    @Test
    void updateDeliveryStatus_deliveryOfAnotherVendor_throwsNotFoundAndKeepsStatus() {
        // Given / Arrange
        final VendorDelivery foreign = delivery(DeliveryStatus.SCHEDULED);
        when(deliveries.findForUpdateById("dl-1")).thenReturn(Optional.of(foreign));
        when(contracts.findVendorIdById("c-1")).thenReturn(Optional.of("v-02"));

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class,
                () -> service.updateDeliveryStatus("dl-1", DeliveryStatus.IN_TRANSIT, "v-01", "u-vendor"));

        // Then / Assert
        assertRejected(ex, ErrorCode.NOT_FOUND, "Không tìm thấy đợt giao hàng");
        assertEquals(DeliveryStatus.SCHEDULED, foreign.getStatus());
    }

    @Test
    void updateDeliveryStatus_skippingAStep_throwsConflictAndKeepsStatus() {
        // Given / Arrange
        final VendorDelivery scheduled = delivery(DeliveryStatus.SCHEDULED);
        when(deliveries.findForUpdateById("dl-1")).thenReturn(Optional.of(scheduled));

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class, () -> service.updateDeliveryStatus("dl-1", DeliveryStatus.DELIVERED, null, ACTOR));

        // Then / Assert
        assertRejected(ex, ErrorCode.CONFLICT, "Không thể chuyển sang trạng thái này");
        assertEquals(DeliveryStatus.SCHEDULED, scheduled.getStatus());
    }

    @Test
    void updateDeliveryStatus_installedDelivery_throwsConflict() {
        // Given / Arrange
        when(deliveries.findForUpdateById("dl-1")).thenReturn(Optional.of(delivery(DeliveryStatus.INSTALLED)));

        // When / Act
        final ApiException ex = assertThrows(
                ApiException.class, () -> service.updateDeliveryStatus("dl-1", DeliveryStatus.INSTALLED, null, ACTOR));

        // Then / Assert
        assertRejected(ex, ErrorCode.CONFLICT, "Không thể chuyển sang trạng thái này");
    }

    @Test
    void updateDeliveryStatus_nextStepByOwningVendor_advancesAndAuditsDeliveryId() {
        // Given / Arrange
        final VendorDelivery inTransit = delivery(DeliveryStatus.IN_TRANSIT);
        when(deliveries.findForUpdateById("dl-1")).thenReturn(Optional.of(inTransit));
        when(contracts.findVendorIdById("c-1")).thenReturn(Optional.of("v-01"));

        // When / Act
        final VendorDeliveryResponse updated =
                service.updateDeliveryStatus("dl-1", DeliveryStatus.DELIVERED, "v-01", "u-vendor");

        // Then / Assert
        assertEquals(DeliveryStatus.DELIVERED, updated.status());
        assertEquals(DeliveryStatus.DELIVERED, inTransit.getStatus());
        verify(audit).record("u-vendor", AuditActions.DELIVERY_STATUS, "dl-1");
    }

    @Test
    void get_vendorAskingForAnotherVendor_throwsNotFoundWithoutLoadingIt() {
        // Given / Arrange
        final String foreign = "v-02";

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.get(foreign, "v-01"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy nhà cung cấp", ex.getDetail());
        verify(vendors, never()).findById(anyString());
    }

    @Test
    void contract_contractOfAnotherVendor_throwsNotFound() {
        // Given / Arrange
        final VendorContractRepository.VendorContractRow row = mock(VendorContractRepository.VendorContractRow.class);
        when(row.getVendorId()).thenReturn("v-02");
        when(contracts.findRowById("c-2")).thenReturn(Optional.of(row));

        // When / Act
        final ApiException ex = assertThrows(ApiException.class, () -> service.contract("c-2", "v-01"));

        // Then / Assert
        assertEquals(ErrorCode.NOT_FOUND, ex.getCode());
        assertEquals("Không tìm thấy hợp đồng", ex.getDetail());
    }
}
