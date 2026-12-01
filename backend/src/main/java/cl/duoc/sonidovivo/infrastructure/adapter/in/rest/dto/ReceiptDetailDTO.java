package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptLine;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Full receipt: header plus its {@code DETALLE_VENTA} lines.
 */
public record ReceiptDetailDTO(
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
        long totalClp,
        List<Line> lines
) {

    public record Line(String productCode, int quantity, long unitPriceClp, long lineTotalClp) {

        private static Line fromDomain(ReceiptLine line) {
            return new Line(line.productCode(), line.quantity(), line.unitPriceClp(), line.lineTotalClp());
        }
    }

    public static ReceiptDetailDTO fromDomain(Receipt receipt) {
        return new ReceiptDetailDTO(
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
                receipt.totalClp(),
                receipt.lines().stream().map(Line::fromDomain).toList()
        );
    }
}
