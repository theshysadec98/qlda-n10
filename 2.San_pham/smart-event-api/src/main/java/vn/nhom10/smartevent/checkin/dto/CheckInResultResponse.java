package vn.nhom10.smartevent.checkin.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import vn.nhom10.smartevent.ticketing.dto.TicketResponse;
import vn.nhom10.smartevent.ticketing.rule.CheckInReason;

/**
 * Answer of {@code POST /checkins}: FE {@code CheckInResult & { checkIn?: CheckIn }}. Absent parts are omitted.
 *
 * @param ok whether the ticket was checked in now
 * @param reason rejection reason, only when {@code ok} is false
 * @param ticket matched ticket (after the update when {@code ok}); absent for {@code empty} / {@code not_found}
 * @param checkIn the new check-in, only when {@code ok}
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckInResultResponse(boolean ok, CheckInReason reason, TicketResponse ticket, CheckInResponse checkIn) {}
