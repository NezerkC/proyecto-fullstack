package cl.duoc.sonidovivo.domain.port.out;

import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import java.util.List;
import java.util.Optional;

/**
 * Outbound port to read receipts from the relational ledger.
 */
public interface ReceiptQueryPort {

    /**
     * Newest receipts first, without lines.
     *
     * @param customerId only this customer's receipts, or {@code null} for every customer
     * @param status     only receipts in this status, or {@code null} for every status
     */
    List<Receipt> findReceipts(String customerId, ReceiptStatus status, int page, int size);

    /** Receipt with its lines. */
    Optional<Receipt> findById(long id);
}
