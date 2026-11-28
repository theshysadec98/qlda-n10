package vn.nhom10.smartevent.common.web;

import org.springframework.core.convert.converter.Converter;
import org.springframework.core.convert.converter.ConverterFactory;
import vn.nhom10.smartevent.common.persistence.CodedEnum;

/**
 * Binds request parameters and path variables of any {@link CodedEnum} type by their lower-case FE code
 * ({@code ?status=published}), so the binding follows {@link CodedEnum#code()} even where a code differs from the
 * constant name.
 *
 * <p>An empty value binds to {@code null} (no filter). An unknown code throws {@link IllegalArgumentException};
 * Spring MVC then reports a type mismatch, rendered 400 {@code "Giá trị không hợp lệ: <value>"} by
 * {@code GlobalExceptionHandler}. Note: when this conversion fails, Spring's {@code TypeConverterDelegate} still
 * falls back to the exact constant name, so {@code ?status=PUBLISHED} is also accepted (harmless; the FE sends
 * codes).
 */
public class CodedEnumConverterFactory implements ConverterFactory<String, CodedEnum> {

    @Override
    public <T extends CodedEnum> Converter<String, T> getConverter(Class<T> targetType) {
        final T[] constants = targetType.getEnumConstants();
        if (constants == null) {
            throw new IllegalStateException(targetType.getName() + " implements CodedEnum but is not an enum");
        }
        return source -> source.isEmpty() ? null : lookup(constants, source);
    }

    private static <T extends CodedEnum> T lookup(T[] constants, String code) {
        for (final T constant : constants) {
            if (constant.code().equals(code)) {
                return constant;
            }
        }
        throw new IllegalArgumentException("Unknown code: " + code);
    }
}
