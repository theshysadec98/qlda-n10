package vn.nhom10.smartevent.analytics.rule;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class TextFoldTest {

    @Test
    void fold_stripsVietnameseDiacriticsAndLowerCases() {
        // Given / Arrange
        final String text = "Tình hình ĐIỂM DANH, đường";

        // When / Act
        final String folded = TextFold.fold(text);

        // Then / Assert
        // Upper-case Đ is lower-cased after the đ → d step, exactly like the FE (so it stays "đ").
        assertEquals("tinh hinh điem danh, duong", folded);
    }

    @Test
    void tokens_splitsOnNonAlphanumericAndDropsEmpty() {
        // Given / Arrange
        final String text = "  AI/ML – Bảo mật 2026 ";

        // When / Act
        final List<String> tokens = TextFold.tokens(text);

        // Then / Assert
        assertEquals(List.of("ai", "ml", "bao", "mat", "2026"), tokens);
    }

    @ParameterizedTest
    @CsvSource({
        "AI, AI/ML, true",
        "AI/ML, AI, true",
        "AI, Blockchain, false",
        "bao mat, Bảo mật, true",
        "Cloud, Bảo mật, false",
        "'', AI, false",
        "AI, '', false",
        "'  ', AI, false"
    })
    void sameTopic_wholeTokenMatchInEitherDirection(String interest, String track, boolean expected) {
        // Given / Arrange
        final String a = interest;

        // When / Act
        final boolean same = TextFold.sameTopic(a, track);

        // Then / Assert
        assertEquals(expected, same);
    }

    @Test
    void containsAny_matchesFoldedSubstrings() {
        // Given / Arrange
        final String folded = TextFold.fold("Có bao nhiêu người đã check-in?");

        // When / Act
        final boolean checkIn = TextFold.containsAny(folded, List.of("diem danh", "check-in"));
        final boolean budget = TextFold.containsAny(folded, List.of("ngan sach"));

        // Then / Assert
        assertTrue(checkIn);
        assertFalse(budget);
    }
}
