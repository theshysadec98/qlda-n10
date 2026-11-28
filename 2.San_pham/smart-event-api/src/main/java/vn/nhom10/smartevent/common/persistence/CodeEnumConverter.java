package vn.nhom10.smartevent.common.persistence;

import jakarta.persistence.AttributeConverter;
import java.util.function.Function;

/**
 * Base JPA converter storing a {@link CodedEnum} as its code. Each enum gets its own concrete
 * {@code @Converter(autoApply = true)} subclass so Hibernate can apply it by attribute type.
 *
 * @param <E> enum type
 */
public abstract class CodeEnumConverter<E extends Enum<E> & CodedEnum> implements AttributeConverter<E, String> {

    private final Function<String, E> parser;

    /**
     * Creates the converter.
     *
     * @param parser resolves a stored code to the constant (throws {@link IllegalArgumentException} if unknown)
     */
    protected CodeEnumConverter(Function<String, E> parser) {
        this.parser = parser;
    }

    @Override
    public String convertToDatabaseColumn(E attribute) {
        return attribute == null ? null : attribute.code();
    }

    @Override
    public E convertToEntityAttribute(String dbData) {
        return dbData == null ? null : parser.apply(dbData);
    }
}
