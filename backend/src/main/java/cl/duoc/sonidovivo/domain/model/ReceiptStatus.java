package cl.duoc.sonidovivo.domain.model;

import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import java.util.Locale;

/**
 * Lifecycle of a receipt, mirroring constraint {@code CHK_VENTA_ESTADO} of Oracle table {@code VENTA}.
 */
public enum ReceiptStatus {
    PENDIENTE,
    LIQUIDADA,
    ANULADA;

    public static ReceiptStatus fromString(String value) {
        if (value == null || value.isBlank()) {
            throw new InvalidDomainDataException("Receipt status must not be blank");
        }
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException ex) {
            throw new InvalidDomainDataException("Unknown receipt status: " + value);
        }
    }
}
