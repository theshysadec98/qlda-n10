package vn.nhom10.smartevent.ticketing;

import jakarta.persistence.Converter;
import vn.nhom10.smartevent.common.persistence.CodeEnumConverter;

/** Stores {@link OrderStatus} as its lower-case code. */
@Converter(autoApply = true)
public class OrderStatusConverter extends CodeEnumConverter<OrderStatus> {

    /** Creates the converter. */
    public OrderStatusConverter() {
        super(OrderStatus::fromCode);
    }
}
