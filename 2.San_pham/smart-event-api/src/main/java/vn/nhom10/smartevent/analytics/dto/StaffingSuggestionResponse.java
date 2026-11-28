package vn.nhom10.smartevent.analytics.dto;

/**
 * Staffing suggestion for an understaffed zone (FE {@code StaffingSuggestion}).
 *
 * @param zoneId zone id
 * @param current distinct staff on shift in the zone at the reading time
 * @param suggested staff needed (one per 50 people)
 * @param reason Vietnamese explanation (FE wording)
 */
public record StaffingSuggestionResponse(String zoneId, int current, int suggested, String reason) {}
