package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import cl.duoc.sonidovivo.domain.model.Receipt;
import java.time.LocalDateTime;

/**
 * One row of the receipt listing (header only).
 */
public record ReceiptSummaryDTO(
        long id,
        long receiptNumber,
        String reference,
        LocalDateTime issuedAt,
        String status,
        String customerId,
        String customerRut,
        String customerName,
        long subtotalClp,
        long discountClp,
        long totalClp
) {

    public static ReceiptSummaryDTO fromDomain(Receipt receipt) {
        return new ReceiptSummaryDTO(
                receipt.id(),
                receipt.receiptNumber(),
                receipt.reference(),
                receipt.issuedAt(),
                receipt.status().name(),
                receipt.customerId(),
                receipt.customerRut(),
                receipt.customerName(),
                receipt.subtotalClp(),
                receipt.discountClp(),
                receipt.totalClp()
        );
    }
}
