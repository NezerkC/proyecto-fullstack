package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptLine;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import cl.duoc.sonidovivo.domain.port.out.ReceiptQueryPort;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

/**
 * Oracle JPA outbound adapter implementing {@link ReceiptQueryPort}. Entities are converted to domain
 * objects inside the transaction because {@code open-in-view} is disabled.
 */
@Repository
@Transactional(readOnly = true)
public class OracleReceiptQueryAdapter implements ReceiptQueryPort {

    private final SpringDataOracleSaleRepository jpaRepository;

    public OracleReceiptQueryAdapter(SpringDataOracleSaleRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public List<Receipt> findReceipts(String customerId, ReceiptStatus status, int page, int size) {
        Long oracleCustomerId = null;
        if (customerId != null) {
            try {
                oracleCustomerId = Long.valueOf(customerId.trim());
            } catch (NumberFormatException ex) {
                // A non numeric id cannot exist in Oracle. Never fall back to "no filter".
                return List.of();
            }
        }
        String statusName = status == null ? null : status.name();

        return jpaRepository.search(oracleCustomerId, statusName, PageRequest.of(page, size)).stream()
                .map(sale -> toDomain(sale, List.of()))
                .toList();
    }

    @Override
    public Optional<Receipt> findById(long id) {
        return jpaRepository.findWithLinesById(id)
                .map(sale -> toDomain(sale, sale.getLines().stream()
                        .map(OracleReceiptQueryAdapter::toDomainLine)
                        .toList()));
    }

    private static Receipt toDomain(OracleSaleEntity sale, List<ReceiptLine> lines) {
        OracleCustomerEntity customer = sale.getCustomer();
        return new Receipt(
                sale.getId(),
                sale.getReceiptNumber(),
                sale.getSaleDate(),
                ReceiptStatus.fromString(sale.getStatus()),
                String.valueOf(customer.getId()),
                customer.getRut(),
                customer.getFirstName() + " " + customer.getLastName(),
                sale.getSubtotal(),
                sale.getDiscount(),
                sale.getTotal(),
                lines
        );
    }

    private static ReceiptLine toDomainLine(OracleSaleLineEntity line) {
        return new ReceiptLine(
                line.getProductCode(),
                line.getQuantity(),
                line.getUnitPrice(),
                line.getLineTotal()
        );
    }
}
