package vn.nhom10.smartevent.analytics.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * One day of the attendance forecast (FE {@code ForecastPoint}).
 *
 * @param date local day {@code yyyy-MM-dd}
 * @param predicted expected attendance (regression × show-up rate, rounded)
 * @param actual cumulative registrations up to that day; absent for days after the last registration
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ForecastPointResponse(String date, long predicted, Integer actual) {}
