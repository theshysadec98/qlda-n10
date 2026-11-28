package vn.nhom10.smartevent.admin;

/**
 * Values written to {@code audit_log.action} by API mutations. The admin audit table shows them as-is, so each label
 * is identical to the one the FE mock writes for the same mutation ({@code src/api/mock/resources/*.ts}); each module
 * adds its own labels here, copied verbatim from its mock resource.
 */
public final class AuditActions {

    /** {@code POST /events} (mock {@code events.create}); target = event name. */
    public static final String EVENT_CREATE = "Tạo sự kiện";

    /** {@code PATCH /tasks/{id}/status} (mock {@code tasks.updateStatus}); target = task id. */
    public static final String TASK_STATUS = "Cập nhật trạng thái công việc";

    /** {@code PUT /sessions} without id (mock {@code program.upsertSession}); target = session title. */
    public static final String SESSION_CREATE = "Thêm phiên";

    /** {@code PUT /sessions} with id (mock {@code program.upsertSession}); target = session id. */
    public static final String SESSION_UPDATE = "Cập nhật phiên";

    /** {@code POST /orders/purchase} (mock {@code orders.purchase}); target = attendee id. */
    public static final String PURCHASE = "Mua vé";

    /** {@code POST /events/{id}/attendees/import} (mock {@code attendees.importMany}); target = event id. */
    public static final String ATTENDEE_IMPORT = "Nhập người tham dự";

    /** {@code POST /attendees/{id}/schedule/{sessionId}/toggle} (mock {@code attendees.toggleSchedule}); target = session id. */
    public static final String SCHEDULE_TOGGLE = "Cập nhật lịch cá nhân";

    /** {@code POST /checkins} with {@code ok: true} (mock {@code checkins.checkIn}); target = ticket code. */
    public static final String CHECK_IN = "Check-in vé";

    /** {@code POST /shifts} (mock {@code staff.assignShift}); target = shift id. */
    public static final String SHIFT_ASSIGN = "Phân công ca";

    /** {@code POST /incidents} (mock {@code staff.reportIncident}); target = {@code "<zoneId>: <description>"}. */
    public static final String INCIDENT_REPORT = "incident.report";

    /** {@code PATCH /vendor-deliveries/{id}/status} (mock {@code vendors.updateDelivery}); target = delivery id. */
    public static final String DELIVERY_STATUS = "Cập nhật trạng thái giao hàng";

    /** {@code PATCH /sponsorships/{id}/stage} (mock {@code sponsors.updateStage}); target = sponsorship id. */
    public static final String SPONSOR_STAGE = "Cập nhật giai đoạn tài trợ";

    /** {@code PATCH /sponsor-benefits/{id}} (mock {@code sponsors.toggleBenefit}); target = benefit id. */
    public static final String SPONSOR_BENEFIT = "Cập nhật quyền lợi tài trợ";

    /** {@code PUT /budget-items} without id (mock {@code budget.upsertItem}); target = item name. */
    public static final String BUDGET_CREATE = "Thêm khoản ngân sách";

    /** {@code PUT /budget-items} with id (mock {@code budget.upsertItem}); target = item id. */
    public static final String BUDGET_UPDATE = "Cập nhật khoản ngân sách";

    /** {@code POST /feedback} (mock {@code feedback.submit}); target = event id. */
    public static final String FEEDBACK_SUBMIT = "Gửi phản hồi";

    private AuditActions() {}
}
