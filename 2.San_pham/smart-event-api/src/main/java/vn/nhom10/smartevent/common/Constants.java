package vn.nhom10.smartevent.common;

import java.time.Duration;

/** Application-wide constants shared by every module. */
public final class Constants {

    /** Business time zone of the event organiser (Vietnam, UTC+7, no DST). */
    public static final String ZONE_ID = "Asia/Ho_Chi_Minh";

    /** Prefix of every REST endpoint. */
    public static final String API_PREFIX = "/api/v1";

    /** Error messages returned in {@code ProblemDetail.detail}; wording matches the FE mock API. */
    public static final class Messages {

        /** Prefix of every "entity not found" message, followed by the entity label. */
        public static final String NOT_FOUND_PREFIX = "Không tìm thấy ";

        /** Detail of a request rejected by bean validation. */
        public static final String VALIDATION_FAILED = "Dữ liệu không hợp lệ";

        /** Fallback for a field error that carries no message. */
        public static final String INVALID_VALUE = "Giá trị không hợp lệ";

        /** Prefix of the 400 detail for a query/path parameter that cannot be converted, followed by the value. */
        public static final String INVALID_VALUE_PREFIX = INVALID_VALUE + ": ";

        /** Event (or event-like range) whose end is not after its start; wording of the FE event wizard. */
        public static final String EVENT_END_BEFORE_START = "Thời gian kết thúc phải sau thời gian bắt đầu";

        /** Session whose end is not after its start; wording of the FE session form. */
        public static final String SESSION_END_BEFORE_START = "Giờ kết thúc phải sau giờ bắt đầu";

        /** Session room missing or belonging to another event. */
        public static final String ROOM_NOT_IN_EVENT = "Phòng không thuộc sự kiện này";

        /** Session references a speaker that does not exist. */
        public static final String UNKNOWN_SPEAKER = "Diễn giả không tồn tại";

        /** Detail of an unexpected server failure (the cause is only logged server-side). */
        public static final String INTERNAL_ERROR = "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau";

        /** Detail of a database constraint violation (duplicate key, foreign key, ...). */
        public static final String DATA_CONFLICT = "Dữ liệu bị trùng hoặc vi phạm ràng buộc";

        /** Detail of a request body that cannot be parsed. */
        public static final String MALFORMED_BODY = "Dữ liệu gửi lên không hợp lệ";

        /** Detail of a 401: no token, or the token is expired / forged. */
        public static final String UNAUTHENTICATED = "Chưa đăng nhập hoặc phiên đã hết hạn";

        /** Detail of a 403: the caller's role lacks the permission. */
        public static final String FORBIDDEN = "Bạn không có quyền thực hiện thao tác này";

        /** Detail of a 403: a vendor/sponsor/staff/attendee user that has no linked profile id. */
        public static final String PROFILE_NOT_LINKED = "Tài khoản chưa được liên kết hồ sơ";

        /** Ticket sale has not started yet. */
        public static final String NOT_YET_ON_SALE = "Chưa mở bán";

        /** Ticket sale is over. */
        public static final String SALES_CLOSED = "Đã đóng bán";

        /** Requested quantity exceeds the remaining quota. */
        public static final String SOLD_OUT = "Hết vé";

        /** Discount code does not exist for the event. */
        public static final String INVALID_DISCOUNT = "Mã giảm giá không hợp lệ";

        /** Discount code reached its usage limit. */
        public static final String DISCOUNT_EXHAUSTED = "Mã giảm giá đã hết lượt sử dụng";

        /** Purchase with no line, or a quantity that is not a positive integer (FE mock wording). */
        public static final String INVALID_QUANTITY = "Số lượng vé không hợp lệ";

        /** Import row with a missing name or an invalid e-mail; {@code %d} = 1-based row number (FE mock wording). */
        public static final String IMPORT_ROW_INVALID = "Dòng %d: họ tên hoặc email không hợp lệ";

        /** Label shown when a check-in code is empty. */
        public static final String CHECKIN_EMPTY = "Chưa nhập mã vé";

        /** Label shown when no ticket matches the code. */
        public static final String CHECKIN_NOT_FOUND = "Không tìm thấy vé";

        /** Label shown when the ticket belongs to another event. */
        public static final String CHECKIN_WRONG_EVENT = "Vé không thuộc sự kiện này";

        /** Label shown when the ticket was cancelled. */
        public static final String CHECKIN_CANCELLED = "Vé đã bị hủy";

        /** Label shown when the ticket was already checked in. */
        public static final String CHECKIN_ALREADY_USED = "Vé đã được check-in";

        /** Shift whose end is not after its start (FE mock {@code staff.assignShift} wording). */
        public static final String SHIFT_END_BEFORE_START = SESSION_END_BEFORE_START;

        /** Incident description shorter than {@link Limits#INCIDENT_DESCRIPTION_MIN} after trimming (FE form). */
        public static final String INCIDENT_DESCRIPTION_TOO_SHORT = Validation.INCIDENT_DESCRIPTION_TOO_SHORT;

        /** Delivery status change that is not the next step of the delivery flow. */
        public static final String DELIVERY_TRANSITION_INVALID = "Không thể chuyển sang trạng thái này";

        /** Reading batch that references a device that does not exist. */
        public static final String UNKNOWN_DEVICE = "Thiết bị không tồn tại";

        /** Reading batch larger than {@link Limits#READINGS_BATCH_MAX}. */
        public static final String READINGS_TOO_MANY = "Mỗi lần gửi tối đa " + Limits.READINGS_BATCH_MAX + " bản ghi";

        /** Feedback that rates a session which is not part of the event. */
        public static final String SESSION_NOT_IN_EVENT = "Phiên không thuộc sự kiện này";

        /** Negative {@code limit} of the audit-log list. */
        public static final String LIMIT_NEGATIVE = "Giới hạn không được âm";

        /** Reading dated more than {@link Limits#READING_FUTURE_SKEW} ahead of the clock. */
        public static final String READING_IN_FUTURE = "Thời điểm đo không được ở tương lai";

        /** Feedback rating the same session twice. */
        public static final String DUPLICATE_SESSION_RATING = "Mỗi phiên chỉ được đánh giá một lần";

        private Messages() {}
    }

    /** Vietnamese entity labels used in {@code "Không tìm thấy <label>"} messages. */
    public static final class Labels {

        /** Application user. */
        public static final String USER = "người dùng";

        /** Event. */
        public static final String EVENT = "sự kiện";

        /** Planning milestone. */
        public static final String MILESTONE = "mốc tiến độ";

        /** Planning task. */
        public static final String TASK = "công việc";

        /** Program session. */
        public static final String SESSION = "phiên";

        /** Attendee. */
        public static final String ATTENDEE = "người tham dự";

        /** Ticket. */
        public static final String TICKET = "vé";

        /** Ticket type. */
        public static final String TICKET_TYPE = "loại vé";

        /** Order. */
        public static final String ORDER = "đơn hàng";

        /** Check-in record. */
        public static final String CHECK_IN = "lượt check-in";

        /** Staff member. */
        public static final String STAFF = "nhân sự";

        /** Floor-plan zone. */
        public static final String ZONE = "khu vực";

        /** Vendor. */
        public static final String VENDOR = "nhà cung cấp";

        /** Vendor contract. */
        public static final String VENDOR_CONTRACT = "hợp đồng";

        /** Vendor delivery. */
        public static final String VENDOR_DELIVERY = "đợt giao hàng";

        /** Sponsor. */
        public static final String SPONSOR = "nhà tài trợ";

        /** Sponsorship package. */
        public static final String SPONSORSHIP = "gói tài trợ";

        /** Sponsor benefit. */
        public static final String SPONSOR_BENEFIT = "quyền lợi";

        /** Budget line. */
        public static final String BUDGET_ITEM = "khoản ngân sách";

        /** Feedback. */
        public static final String FEEDBACK = "phản hồi";

        /** IoT device. */
        public static final String DEVICE = "thiết bị";

        /** Audit-log entry. */
        public static final String AUDIT_LOG = "nhật ký";

        private Labels() {}
    }

    /**
     * Bean Validation messages of request DTOs (compile-time constants so they can be used in annotations);
     * wording matches the FE form validation.
     */
    public static final class Validation {

        /** Event name missing. */
        public static final String EVENT_NAME_REQUIRED = "Vui lòng nhập tên sự kiện";

        /** Event venue missing. */
        public static final String VENUE_REQUIRED = "Vui lòng nhập địa điểm";

        /** Capacity missing. */
        public static final String CAPACITY_REQUIRED = "Vui lòng nhập sức chứa";

        /** Capacity not positive. */
        public static final String CAPACITY_POSITIVE = "Sức chứa phải lớn hơn 0";

        /** Start time missing. */
        public static final String START_REQUIRED = "Vui lòng chọn thời gian bắt đầu";

        /** End time missing. */
        public static final String END_REQUIRED = "Vui lòng chọn thời gian kết thúc";

        /** Task status missing. */
        public static final String STATUS_REQUIRED = "Vui lòng chọn trạng thái";

        /** Event id missing. */
        public static final String EVENT_REQUIRED = "Vui lòng chọn sự kiện";

        /** Attendee id missing. */
        public static final String ATTENDEE_REQUIRED = "Vui lòng chọn người tham dự";

        /** Attendee import with more than {@link Limits#IMPORT_MAX_ROWS} rows. */
        public static final String IMPORT_TOO_MANY_ROWS = "Mỗi lần nhập tối đa 1000 người tham dự";

        /** Session title missing. */
        public static final String SESSION_TITLE_REQUIRED = "Vui lòng nhập tên phiên";

        /** Session track missing. */
        public static final String TRACK_REQUIRED = "Vui lòng chọn track";

        /** Session start time missing (FE session form wording). */
        public static final String SESSION_START_REQUIRED = "Vui lòng chọn giờ bắt đầu";

        /** Session end time missing (FE session form wording). */
        public static final String SESSION_END_REQUIRED = "Vui lòng chọn giờ kết thúc";

        /** Session room missing. */
        public static final String ROOM_REQUIRED = "Vui lòng chọn phòng";

        /** Speaker list missing or containing a blank id. */
        public static final String SPEAKERS_INVALID = "Danh sách diễn giả không hợp lệ";

        /** Check-in body without a {@code code} property (a blank code is a 200 {@code empty} result instead). */
        public static final String CHECKIN_CODE_REQUIRED = "Chưa nhập mã vé";

        /** Check-in method missing. */
        public static final String CHECKIN_METHOD_REQUIRED = "Vui lòng chọn phương thức check-in";

        /** Check-in gate missing. */
        public static final String GATE_REQUIRED = "Vui lòng chọn cổng";

        /** Check-in gate longer than {@link Limits#GATE_MAX}. */
        public static final String GATE_TOO_LONG = "Tên cổng tối đa " + Limits.GATE_MAX + " ký tự";

        /** Staff id missing (FE shift form wording). */
        public static final String STAFF_REQUIRED = "Vui lòng chọn nhân sự";

        /** Zone id missing (FE shift / incident form wording). */
        public static final String ZONE_REQUIRED = "Vui lòng chọn khu vực";

        /** Shift start missing (FE shift form wording). */
        public static final String SHIFT_START_REQUIRED = SESSION_START_REQUIRED;

        /** Shift end missing (FE shift form wording). */
        public static final String SHIFT_END_REQUIRED = SESSION_END_REQUIRED;

        /** Incident description missing or too short (FE incident form wording). */
        public static final String INCIDENT_DESCRIPTION_TOO_SHORT =
                "Mô tả tối thiểu " + Limits.INCIDENT_DESCRIPTION_MIN + " ký tự";

        /** Incident description longer than {@link Limits#INCIDENT_DESCRIPTION_MAX}. */
        public static final String INCIDENT_DESCRIPTION_TOO_LONG =
                "Mô tả tối đa " + Limits.INCIDENT_DESCRIPTION_MAX + " ký tự";

        /** Sponsorship stage missing. */
        public static final String STAGE_REQUIRED = "Vui lòng chọn giai đoạn";

        /** Sponsor benefit {@code done} flag missing. */
        public static final String BENEFIT_DONE_REQUIRED = "Vui lòng chọn trạng thái quyền lợi";

        /** Budget category missing (FE budget form wording). */
        public static final String BUDGET_CATEGORY_REQUIRED = "Chọn danh mục";

        /** Budget name missing (FE budget form wording). */
        public static final String BUDGET_NAME_REQUIRED = "Nhập tên hạng mục";

        /** Budget name longer than {@link Limits#BUDGET_NAME_MAX}. */
        public static final String BUDGET_NAME_TOO_LONG = "Tên hạng mục tối đa " + Limits.BUDGET_NAME_MAX + " ký tự";

        /** Planned amount missing or negative (FE budget form wording). */
        public static final String PLANNED_INVALID = "Dự toán phải là số nguyên không âm";

        /** Actual amount missing or negative (FE budget form wording). */
        public static final String ACTUAL_INVALID = "Thực chi phải là số nguyên không âm";

        /** NPS missing or outside 0..10 (FE survey wording). */
        public static final String NPS_INVALID = "Vui lòng chọn điểm NPS";

        /** Overall rating missing or outside 1..5 (FE survey wording). */
        public static final String RATING_INVALID = "Vui lòng chọn đánh giá chung";

        /** A session rating outside 1..5 or without a session. */
        public static final String SESSION_RATING_INVALID = "Đánh giá phiên phải từ 1 đến 5 sao";

        /** Feedback comment longer than {@link Limits#FEEDBACK_COMMENT_MAX} (FE survey wording). */
        public static final String COMMENT_TOO_LONG = "Nhận xét tối đa " + Limits.FEEDBACK_COMMENT_MAX + " ký tự";

        /** Reading without a device id. */
        public static final String READING_DEVICE_REQUIRED = "Vui lòng chọn thiết bị";

        /** Reading without a time. */
        public static final String READING_AT_REQUIRED = "Vui lòng nhập thời điểm đo";

        /** Reading with a negative people count. */
        public static final String READING_PEOPLE_INVALID = "Số người không được âm";

        /** Null element in the readings array. */
        public static final String READING_REQUIRED = "Bản ghi cảm biến không hợp lệ";

        /** Assistant question missing or blank (the FE chat ignores blank input). */
        public static final String QUESTION_REQUIRED = "Vui lòng nhập câu hỏi";

        /** Assistant question longer than {@link Limits#CHAT_QUESTION_MAX}. */
        public static final String QUESTION_TOO_LONG = "Câu hỏi tối đa " + Limits.CHAT_QUESTION_MAX + " ký tự";

        private Validation() {}
    }

    /** Prefixes of server-generated ids ({@code <prefix>-<uuid>}), mirroring the FE mock prefixes. */
    public static final class IdPrefixes {

        /** Event. */
        public static final String EVENT = "e";

        /** Program session. */
        public static final String SESSION = "ses";

        /** Audit log entry. */
        public static final String AUDIT_LOG = "al";

        /** Attendee. */
        public static final String ATTENDEE = "att";

        /** Order. */
        public static final String ORDER = "ord";

        /** Ticket. */
        public static final String TICKET = "tk";

        /** Income entry. */
        public static final String INCOME = "inc";

        /** Check-in. */
        public static final String CHECK_IN = "ci";

        /** Shift. */
        public static final String SHIFT = "sh";

        /** Budget line. */
        public static final String BUDGET_ITEM = "bi";

        /** Feedback. */
        public static final String FEEDBACK = "fb";

        private IdPrefixes() {}
    }

    /** Request size limits (compile-time constants so they can be used in annotations). */
    public static final class Limits {

        /** Maximum rows of one attendee import (bounds the all-or-nothing transaction). */
        public static final int IMPORT_MAX_ROWS = 1000;

        /** Maximum length of a check-in gate name ({@code check_in.gate} column). */
        public static final int GATE_MAX = 64;

        /** Minimum trimmed length of an incident description (FE incident form). */
        public static final int INCIDENT_DESCRIPTION_MIN = 10;

        /**
         * Maximum length of an incident description, so {@code "<zoneId>: <description>"} fits the 1024-char
         * {@code audit_log.target} column (zone ids are at most 64 chars).
         */
        public static final int INCIDENT_DESCRIPTION_MAX = 900;

        /** Maximum length of a budget line name ({@code budget_item.name} column). */
        public static final int BUDGET_NAME_MAX = 255;

        /** Maximum length of a feedback comment (FE survey). */
        public static final int FEEDBACK_COMMENT_MAX = 1000;

        /** Maximum readings in one ingest call (the simulator sends one per device per tick). */
        public static final int READINGS_BATCH_MAX = 500;

        /** Readings kept per device (rolling window). */
        public static final int READINGS_PER_DEVICE = 60;

        /** How far ahead of the clock a reading time may be (client/server clock skew). */
        public static final Duration READING_FUTURE_SKEW = Duration.ofMinutes(5);

        /** Maximum entries returned by one audit-log list call. */
        public static final int AUDIT_LIST_MAX = 1000;

        /** Session recommendations returned when no {@code limit} is given (FE default). */
        public static final int RECOMMENDATIONS_DEFAULT = 3;

        /** Maximum length of an assistant question. */
        public static final int CHAT_QUESTION_MAX = 500;

        private Limits() {}
    }

    /** Ticket codes ({@code <prefix>-<4 digits>}), generated like the FE mock {@code orders.ts}. */
    public static final class TicketCodes {

        /** Prefix of an event that has no ticket code yet. */
        public static final String DEFAULT_PREFIX = "VTS";

        /** Separator between prefix and sequence number. */
        public static final String SEPARATOR = "-";

        /** Sequence format: zero-padded to 4 digits. */
        public static final String SEQUENCE_FORMAT = "%04d";

        /** Namespace of the transaction-scoped advisory lock serializing code allocation per prefix. */
        public static final String LOCK_NAMESPACE = "ticket-code:";

        private TicketCodes() {}
    }

    /** Notes written on generated income rows (FE mock wording). */
    public static final class IncomeNotes {

        /** Note of a ticket-sale income row, followed by the order id ({@code "Đơn ord-..."}). */
        public static final String ORDER_PREFIX = "Đơn ";

        private IncomeNotes() {}
    }

    /** Extra property names added to {@code ProblemDetail}. */
    public static final class ProblemProperties {

        /** Map of {@code field -> message} on validation errors, or {@code row number -> message} on imports. */
        public static final String ERRORS = "errors";

        private ProblemProperties() {}
    }

    private Constants() {}
}
