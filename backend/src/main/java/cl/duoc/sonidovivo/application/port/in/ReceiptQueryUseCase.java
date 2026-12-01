package cl.duoc.sonidovivo.application.port.in;

import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import java.util.List;

/**
 * Inbound port to consult receipts, applying who is allowed to see which ones.
 */
public interface ReceiptQueryUseCase {

    /**
     * Who is asking.
     *
     * @param username    authenticated account
     * @param canViewAll  true for staff (ADMIN, VENDEDOR); false restricts to the account's own receipts
     */
    record Requester(String username, boolean canViewAll) {
    }

    List<Receipt> listReceipts(Requester requester, ReceiptStatus status, int page, int size);

    Receipt getReceipt(Requester requester, long id);
}
