package vn.nhom10.smartevent.analytics.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import vn.nhom10.smartevent.common.Constants;

/**
 * Body of {@code POST /ai/chat}.
 *
 * @param eventId event the question is about
 * @param question question as typed (any accents/case)
 */
public record ChatRequest(
        @NotBlank(message = Constants.Validation.EVENT_REQUIRED)
        String eventId,

        @NotBlank(message = Constants.Validation.QUESTION_REQUIRED)
        @Size(max = Constants.Limits.CHAT_QUESTION_MAX, message = Constants.Validation.QUESTION_TOO_LONG)
        String question) {}
