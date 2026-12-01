package cl.duoc.sonidovivo.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase.Requester;
import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import cl.duoc.sonidovivo.domain.exception.ReceiptAccessDeniedException;
import cl.duoc.sonidovivo.domain.exception.ReceiptNotFoundException;
import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import cl.duoc.sonidovivo.domain.port.out.ReceiptQueryPort;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ReceiptServiceTest {

    private static final Requester STAFF = new Requester("vendedor", true);
    private static final Requester CUSTOMER = new Requester("usuario", false);

    private final ReceiptQueryPort receipts = mock(ReceiptQueryPort.class);
    private final CustomerAccountPort accounts = mock(CustomerAccountPort.class);
    private final ReceiptService service = new ReceiptService(receipts, accounts);

    private static Receipt receiptOf(String customerId) {
        return new Receipt(1001, 5001, LocalDateTime.of(2026, 11, 30, 10, 0), ReceiptStatus.PENDIENTE,
                customerId, "15.482.913-4", "Carlos Valenzuela Pinto", 849_990, 0, 849_990, List.of());
    }

    @Test
    void staffListsEveryCustomer() {
        service.listReceipts(STAFF, ReceiptStatus.LIQUIDADA, 1, 10);

        verify(receipts).findReceipts(null, ReceiptStatus.LIQUIDADA, 1, 10);
        verifyNoInteractions(accounts);
    }

    @Test
    void customerListIsRestrictedToOwnCustomerId() {
        when(accounts.findCustomerIdByUsername("usuario")).thenReturn(Optional.of("1"));
        when(receipts.findReceipts("1", null, 0, 20)).thenReturn(List.of(receiptOf("1")));

        assertThat(service.listReceipts(CUSTOMER, null, 0, 20)).hasSize(1);
    }

    @Test
    void accountWithoutCustomerGetsEmptyListAndNeverAnUnfilteredQuery() {
        when(accounts.findCustomerIdByUsername("usuario")).thenReturn(Optional.empty());

        assertThat(service.listReceipts(CUSTOMER, null, 0, 20)).isEmpty();
        verify(receipts, never()).findReceipts(any(), any(), anyInt(), anyInt());
    }

    @Test
    void invalidPaginationIsRejected() {
        assertThatThrownBy(() -> service.listReceipts(STAFF, null, -1, 20))
                .isInstanceOf(InvalidDomainDataException.class);
        assertThatThrownBy(() -> service.listReceipts(STAFF, null, 0, 0))
                .isInstanceOf(InvalidDomainDataException.class);
        assertThatThrownBy(() -> service.listReceipts(STAFF, null, 0, ReceiptService.MAX_PAGE_SIZE + 1))
                .isInstanceOf(InvalidDomainDataException.class);
        verifyNoInteractions(receipts);
    }

    @Test
    void customerReadsOwnReceipt() {
        when(receipts.findById(1001)).thenReturn(Optional.of(receiptOf("1")));
        when(accounts.findCustomerIdByUsername("usuario")).thenReturn(Optional.of("1"));

        assertThat(service.getReceipt(CUSTOMER, 1001).reference()).isEqualTo("BOL-5001");
    }

    @Test
    void customerCannotReadForeignReceipt() {
        when(receipts.findById(1001)).thenReturn(Optional.of(receiptOf("2")));
        when(accounts.findCustomerIdByUsername("usuario")).thenReturn(Optional.of("1"));

        assertThatThrownBy(() -> service.getReceipt(CUSTOMER, 1001))
                .isInstanceOf(ReceiptAccessDeniedException.class);
    }

    @Test
    void accountWithoutCustomerCannotReadAnyReceipt() {
        when(receipts.findById(1001)).thenReturn(Optional.of(receiptOf("1")));
        when(accounts.findCustomerIdByUsername("usuario")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getReceipt(CUSTOMER, 1001))
                .isInstanceOf(ReceiptAccessDeniedException.class);
    }

    @Test
    void missingReceiptIsNotFound() {
        when(receipts.findById(9)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getReceipt(STAFF, 9)).isInstanceOf(ReceiptNotFoundException.class);
    }
}
