package vn.nhom10.smartevent.vendor;

import java.util.List;
import org.springframework.lang.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.nhom10.smartevent.admin.AuditActions;
import vn.nhom10.smartevent.admin.AuditService;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.error.ApiException;
import vn.nhom10.smartevent.common.error.ErrorCode;
import vn.nhom10.smartevent.vendor.dto.VendorContractResponse;
import vn.nhom10.smartevent.vendor.dto.VendorDeliveryResponse;
import vn.nhom10.smartevent.vendor.dto.VendorMapper;
import vn.nhom10.smartevent.vendor.dto.VendorResponse;
import vn.nhom10.smartevent.vendor.rule.DeliveryFlow;

/**
 * Vendor directory, contracts and deliveries (FE {@code api.vendors}, mock {@code vendors.ts}).
 *
 * <p>Scoping contract: every {@code vendorId} / {@code ownVendorId} argument is already the effective value chosen by
 * the controller ({@code Scope.vendorId}): a vendor user's own id, {@code null} for roles that see every vendor.
 * Reading or changing a row of another vendor by id answers 404 exactly like an unknown id, so the existence of other
 * vendors' rows does not leak.
 */
@Service
@Transactional(readOnly = true)
public class VendorService {

    private final VendorRepository vendors;
    private final VendorContractRepository contracts;
    private final VendorDeliveryRepository deliveries;
    private final AuditService audit;

    /**
     * Creates the service.
     *
     * @param vendors vendor repository
     * @param contracts contract repository
     * @param deliveries delivery repository
     * @param audit audit trail
     */
    public VendorService(
            VendorRepository vendors,
            VendorContractRepository contracts,
            VendorDeliveryRepository deliveries,
            AuditService audit) {
        this.vendors = vendors;
        this.contracts = contracts;
        this.deliveries = deliveries;
        this.audit = audit;
    }

    /**
     * Lists vendors.
     *
     * @param vendorId vendor filter, {@code null} for all
     * @return vendors ordered by name, then id
     */
    public List<VendorResponse> list(@Nullable String vendorId) {
        return vendors.findRows(null, vendorId).stream()
                .map(VendorMapper::toResponse)
                .toList();
    }

    /**
     * Returns one vendor.
     *
     * @param id vendor id
     * @param ownVendorId the caller's own vendor id when it is a vendor user, otherwise {@code null}
     * @return the vendor
     * @throws ApiException 404 {@code "Không tìm thấy nhà cung cấp"} when unknown or not the caller's own
     */
    public VendorResponse get(String id, @Nullable String ownVendorId) {
        if (isForeign(ownVendorId, id)) {
            throw ApiException.notFound(Constants.Labels.VENDOR);
        }
        return vendors.findById(id)
                .map(VendorMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.VENDOR));
    }

    /**
     * Lists contracts.
     *
     * @param eventId event filter, {@code null} for all
     * @param vendorId vendor filter, {@code null} for all
     * @return contracts ordered by title, then id
     */
    public List<VendorContractResponse> contracts(@Nullable String eventId, @Nullable String vendorId) {
        return contracts.findRows(eventId, vendorId).stream()
                .map(VendorMapper::toResponse)
                .toList();
    }

    /**
     * Returns one contract.
     *
     * @param id contract id
     * @param ownVendorId the caller's own vendor id when it is a vendor user, otherwise {@code null}
     * @return the contract
     * @throws ApiException 404 {@code "Không tìm thấy hợp đồng"} when unknown or owned by another vendor
     */
    public VendorContractResponse contract(String id, @Nullable String ownVendorId) {
        return contracts
                .findRowById(id)
                .filter(row -> !isForeign(ownVendorId, row.getVendorId()))
                .map(VendorMapper::toResponse)
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.VENDOR_CONTRACT));
    }

    /**
     * Lists deliveries.
     *
     * @param eventId event filter (via the contract), {@code null} for all
     * @param vendorId vendor filter (via the contract), {@code null} for all
     * @param contractId contract filter, {@code null} for all
     * @return deliveries ordered by schedule, then id
     */
    public List<VendorDeliveryResponse> deliveries(
            @Nullable String eventId, @Nullable String vendorId, @Nullable String contractId) {
        return deliveries.findRows(eventId, vendorId, contractId).stream()
                .map(VendorMapper::toResponse)
                .toList();
    }

    /**
     * Advances a delivery to the next step of {@link DeliveryFlow}. The row is locked ({@code SELECT ... FOR UPDATE})
     * so concurrent requests are serialized and the loser sees the new status. Audits
     * {@value AuditActions#DELIVERY_STATUS} (target = delivery id).
     *
     * @param id delivery id
     * @param status requested status
     * @param ownVendorId the caller's own vendor id when it is a vendor user, otherwise {@code null}
     * @param actorId acting user (audit)
     * @return the updated delivery
     * @throws ApiException 404 {@code "Không tìm thấy đợt giao hàng"} when unknown or owned by another vendor; 409
     *     {@code "Không thể chuyển sang trạng thái này"} when {@code status} is not the next step (nothing audited)
     */
    @Transactional
    public VendorDeliveryResponse updateDeliveryStatus(
            String id, DeliveryStatus status, @Nullable String ownVendorId, String actorId) {
        final VendorDelivery delivery = deliveries
                .findForUpdateById(id)
                .filter(d -> !isForeign(ownVendorId, vendorOf(d)))
                .orElseThrow(() -> ApiException.notFound(Constants.Labels.VENDOR_DELIVERY));
        if (!DeliveryFlow.canAdvance(delivery.getStatus(), status)) {
            throw new ApiException(ErrorCode.CONFLICT, Constants.Messages.DELIVERY_TRANSITION_INVALID);
        }
        delivery.setStatus(status);
        audit.record(actorId, AuditActions.DELIVERY_STATUS, id);
        return VendorMapper.toResponse(delivery);
    }

    private String vendorOf(VendorDelivery delivery) {
        return contracts.findVendorIdById(delivery.getContractId()).orElse(null);
    }

    private static boolean isForeign(@Nullable String ownVendorId, @Nullable String vendorId) {
        return ownVendorId != null && !ownVendorId.equals(vendorId);
    }
}
