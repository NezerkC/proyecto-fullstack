package cl.duoc.sonidovivo.application.service;

import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase;
import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import cl.duoc.sonidovivo.domain.exception.ReceiptAccessDeniedException;
import cl.duoc.sonidovivo.domain.exception.ReceiptNotFoundException;
import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import cl.duoc.sonidovivo.domain.port.out.ReceiptQueryPort;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Pure Java application service for receipt queries. The ownership rule lives here, not in the
 * controller, so it holds for any inbound adapter.
 */
public class ReceiptService implements ReceiptQueryUseCase {

    public static final int MAX_PAGE_SIZE = 100;

    private final ReceiptQueryPort receiptQueryPort;
    private final CustomerAccountPort customerAccountPort;

    public ReceiptService(ReceiptQueryPort receiptQueryPort, CustomerAccountPort customerAccountPort) {
        this.receiptQueryPort = Objects.requireNonNull(receiptQueryPort, "ReceiptQueryPort must not be null");
        this.customerAccountPort = Objects.requireNonNull(
                customerAccountPort,
                "CustomerAccountPort must not be null"
        );
    }

    @Override
    public List<Receipt> listReceipts(Requester requester, ReceiptStatus status, int page, int size) {
        if (page < 0) {
            throw new InvalidDomainDataException("Page index must not be negative: " + page);
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new InvalidDomainDataException("Page size must be between 1 and " + MAX_PAGE_SIZE + ": " + size);
        }

        if (requester.canViewAll()) {
            return receiptQueryPort.findReceipts(null, status, page, size);
        }

        // An account without a linked customer must get nothing: a null filter would return everything.
        Optional<String> ownCustomerId = customerAccountPort.findCustomerIdByUsername(requester.username());
        return ownCustomerId
                .map(customerId -> receiptQueryPort.findReceipts(customerId, status, page, size))
                .orElseGet(List::of);
    }

    @Override
    public Receipt getReceipt(Requester requester, long id) {
        Receipt receipt = receiptQueryPort.findById(id)
                .orElseThrow(() -> new ReceiptNotFoundException("Receipt not found with id: " + id));

        if (requester.canViewAll()) {
            return receipt;
        }

        boolean isOwner = customerAccountPort.findCustomerIdByUsername(requester.username())
                .map(receipt::belongsTo)
                .orElse(false);
        if (!isOwner) {
            throw new ReceiptAccessDeniedException("You are not allowed to view this receipt");
        }
        return receipt;
    }
}
