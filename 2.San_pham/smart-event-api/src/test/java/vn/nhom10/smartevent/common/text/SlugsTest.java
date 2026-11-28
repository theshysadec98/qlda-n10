package vn.nhom10.smartevent.common.text;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Collections;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SlugsTest {

    private static final String FALLBACK = "su-kien";

    @ParameterizedTest
    @CsvSource({
        "'Hội chợ Khởi nghiệp Xanh 2027', hoi-cho-khoi-nghiep-xanh-2027",
        "'Lễ hội Âm nhạc Mùa Thu 2026', le-hoi-am-nhac-mua-thu-2026",
        "'Vietnam Tech Summit 2026', vietnam-tech-summit-2026",
        "'  Đà Nẵng -- Đêm nhạc!!  ', da-nang-dem-nhac",
        "'Sự kiện mới', su-kien-moi"
    })
    void slugify_vietnameseName_stripsDiacriticsLikeTheFrontend(String name, String expected) {
        // Given / Arrange
        final String input = name;

        // When / Act
        final String slug = Slugs.slugify(input, FALLBACK);

        // Then / Assert
        assertEquals(expected, slug);
    }

    @Test
    void slugify_nothingAlphanumeric_returnsFallback() {
        // Given / Arrange
        final String input = "!!! ???";

        // When / Act
        final String slug = Slugs.slugify(input, FALLBACK);

        // Then / Assert
        assertEquals(FALLBACK, slug);
    }

    @Test
    void unique_baseFree_returnsBase() {
        // Given / Arrange
        final Set<String> taken = Collections.emptySet();

        // When / Act
        final String slug = Slugs.unique("hoi-thao", taken);

        // Then / Assert
        assertEquals("hoi-thao", slug);
    }

    @Test
    void unique_baseAndSecondTaken_returnsFirstFreeNumberedSuffix() {
        // Given / Arrange
        final Set<String> taken = Set.of("hoi-thao", "hoi-thao-2", "hoi-thao-4");

        // When / Act
        final String slug = Slugs.unique("hoi-thao", taken);

        // Then / Assert
        assertEquals("hoi-thao-3", slug);
    }
}
