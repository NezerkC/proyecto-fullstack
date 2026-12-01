package cl.duoc.sonidovivo.domain.model;

/**
 * One product line of a receipt (Oracle table {@code DETALLE_VENTA}).
 *
 * <p>The product code is kept as plain text: it is historical data, so reading an old receipt must not
 * fail because the catalog rules for SKUs changed.</p>
 */
public record ReceiptLine(
        String productCode,
        int quantity,
        long unitPriceClp,
        long lineTotalClp
) {
}
