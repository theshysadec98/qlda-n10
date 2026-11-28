package vn.nhom10.smartevent.analytics.dto;

/**
 * Answer of the simulated assistant ({@code POST /ai/chat}).
 *
 * @param answer Vietnamese answer text (FE {@code chat} wording)
 */
public record ChatResponse(String answer) {}
