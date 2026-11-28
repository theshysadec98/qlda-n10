package vn.nhom10.smartevent.sponsor.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * FE {@code Sponsor} ({@code src/domain/sponsor.ts}); {@code logoUrl} is omitted when absent.
 *
 * @param id sponsor id
 * @param name name
 * @param logoUrl logo URL or null
 * @param contactName contact person
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record SponsorResponse(String id, String name, String logoUrl, String contactName) {}
