package cl.duoc.sonidovivo.domain.model;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Read model of an issued receipt (Oracle {@code VENTA} joined with {@code CLIENTE}).
 * Listings carry no lines; only the detail query loads them.
 */
public record Receipt(
        long id,
        long receiptNumber,
        LocalDateTime issuedAt,
        ReceiptStatus status,
        String customerId,
        String customerRut,
        String customerName,
        long subtotalClp,
        long discountClp,
        long totalClp,
        List<ReceiptLine> lines
) {

    public Receipt {
        lines = lines == null ? List.of() : List.copyOf(lines);
    }

    /** Same reference that {@code SP_REGISTRAR_VENTA} returns when the sale is registered. */
    public String reference() {
        return "BOL-" + receiptNumber;
    }

    public boolean belongsTo(String otherCustomerId) {
        return customerId.equals(otherCustomerId);
    }
}
