package vn.nhom10.smartevent.attendee.dto;

import vn.nhom10.smartevent.attendee.Segment;

/**
 * One row of {@code POST /events/{eventId}/attendees/import} (FE {@code AttendeeImportRow}). Rows are validated by
 * {@code AttendeeService} so a bad row yields the mock's {@code "Dòng N: ..."} message.
 *
 * @param fullName required, non-empty
 * @param email required, valid e-mail
 * @param phone optional, {@code ""} when absent
 * @param company optional, omitted when absent or empty
 * @param segment optional, {@code standard} when absent
 */
public record AttendeeImportRow(String fullName, String email, String phone, String company, Segment segment) {}
