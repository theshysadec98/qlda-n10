package vn.nhom10.smartevent.vendor;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.nhom10.smartevent.common.Constants;
import vn.nhom10.smartevent.common.security.CurrentUser;
import vn.nhom10.smartevent.common.security.Policies;
import vn.nhom10.smartevent.common.security.Scope;
import vn.nhom10.smartevent.vendor.dto.DeliveryStatusRequest;
import vn.nhom10.smartevent.vendor.dto.VendorContractResponse;
import vn.nhom10.smartevent.vendor.dto.VendorDeliveryResponse;
import vn.nhom10.smartevent.vendor.dto.VendorResponse;

/**
 * {@code /vendors}, {@code /vendor-contracts}, {@code /vendor-deliveries}. Vendor users are scoped server-side to their
 * own vendor: the {@code vendorId} filter is replaced by the linked vendor id and other vendors' rows answer 404.
 */
@RestController
@RequestMapping(Constants.API_PREFIX)
@PreAuthorize(Policies.VENDORS_VIEW)
public class VendorController {

    private final VendorService vendorService;

    /**
     * Creates the controller.
     *
     * @param vendorService vendor directory, contracts and deliveries
     */
    public VendorController(VendorService vendorService) {
        this.vendorService = vendorService;
    }

    /**
     * {@code GET /vendors?vendorId=}.
     *
     * @param vendorId optional vendor filter (ignored for vendor users: always their own)
     * @param user caller
     * @return vendors ordered by name
     */
    @GetMapping("/vendors")
    public List<VendorResponse> vendors(@RequestParam(required = false) String vendorId, CurrentUser user) {
        return vendorService.list(Scope.vendorId(user, vendorId));
    }

    /**
     * {@code GET /vendors/{id}}.
     *
     * @param id vendor id
     * @param user caller
     * @return the vendor; 404 when unknown or (for vendor users) another vendor
     */
    @GetMapping("/vendors/{id}")
    public VendorResponse vendor(@PathVariable String id, CurrentUser user) {
        return vendorService.get(id, Scope.vendorId(user, null));
    }

    /**
     * {@code GET /vendor-contracts?eventId=&vendorId=}.
     *
     * @param eventId optional event filter
     * @param vendorId optional vendor filter (ignored for vendor users: always their own)
     * @param user caller
     * @return contracts ordered by title
     */
    @GetMapping("/vendor-contracts")
    public List<VendorContractResponse> contracts(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String vendorId,
            CurrentUser user) {
        return vendorService.contracts(eventId, Scope.vendorId(user, vendorId));
    }

    /**
     * {@code GET /vendor-contracts/{id}}.
     *
     * @param id contract id
     * @param user caller
     * @return the contract; 404 when unknown or (for vendor users) another vendor's
     */
    @GetMapping("/vendor-contracts/{id}")
    public VendorContractResponse contract(@PathVariable String id, CurrentUser user) {
        return vendorService.contract(id, Scope.vendorId(user, null));
    }

    /**
     * {@code GET /vendor-deliveries?eventId=&vendorId=&contractId=}.
     *
     * @param eventId optional event filter
     * @param vendorId optional vendor filter (ignored for vendor users: always their own)
     * @param contractId optional contract filter
     * @param user caller
     * @return deliveries ordered by schedule
     */
    @GetMapping("/vendor-deliveries")
    public List<VendorDeliveryResponse> deliveries(
            @RequestParam(required = false) String eventId,
            @RequestParam(required = false) String vendorId,
            @RequestParam(required = false) String contractId,
            CurrentUser user) {
        return vendorService.deliveries(eventId, Scope.vendorId(user, vendorId), contractId);
    }

    /**
     * {@code PATCH /vendor-deliveries/{id}/status} (organizer, or the owning vendor): next step of the delivery flow only.
     *
     * @param id delivery id
     * @param request {@code {status}}
     * @param user caller (actor)
     * @return the updated delivery; 404 when unknown or another vendor's, 409 when not the next step
     */
    @PatchMapping("/vendor-deliveries/{id}/status")
    @PreAuthorize(Policies.VENDOR_DELIVERY_UPDATE)
    public VendorDeliveryResponse updateDeliveryStatus(
            @PathVariable String id, @Valid @RequestBody DeliveryStatusRequest request, CurrentUser user) {
        return vendorService.updateDeliveryStatus(id, request.status(), Scope.vendorId(user, null), user.id());
    }
}
