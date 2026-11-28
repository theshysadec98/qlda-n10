package vn.nhom10.smartevent.program.dto;

/**
 * FE {@code Speaker} ({@code src/domain/program.ts}).
 *
 * @param id speaker id
 * @param name name
 * @param title job title
 * @param company company
 */
public record SpeakerResponse(String id, String name, String title, String company) {}
