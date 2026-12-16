package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import static org.assertj.core.api.Assertions.assertThat;

import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptLine;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Runs the real JPA queries on H2 in Oracle mode. It checks mapping, filters and paging, not Oracle
 * itself. The test is not transactional so that lazy associations must be loaded by the adapter, as in
 * production with {@code open-in-view: false}.
 */
@DataJpaTest
@Import(OracleReceiptQueryAdapter.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@TestPropertySource(properties = {
        // The shared test application.yaml turns JPA off; this test needs it (Mongo stays off).
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.mongodb.autoconfigure.MongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoRepositoriesAutoConfiguration",
        "spring.test.database.replace=none",
        "spring.datasource.url=jdbc:h2:mem:receipts;MODE=Oracle;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=none"
})
@Sql(scripts = "/sql/receipts.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class OracleReceiptQueryAdapterTest {

    @Autowired
    private OracleReceiptQueryAdapter adapter;

    @Test
    void listsEveryReceiptNewestFirstWithCustomerAndNoLines() {
        var receipts = adapter.findReceipts(null, null, 0, 20);

        assertThat(receipts).extracting(Receipt::id).containsExactly(1003L, 1002L, 1001L);
        assertThat(receipts.get(1).customerName()).isEqualTo("Valentina Morales Soto");
        assertThat(receipts).allSatisfy(r -> assertThat(r.lines()).isEmpty());
    }

    @Test
    void filtersByCustomerAndStatus() {
        assertThat(adapter.findReceipts("1", null, 0, 20)).extracting(Receipt::id)
                .containsExactly(1003L, 1001L);
        assertThat(adapter.findReceipts(null, ReceiptStatus.PENDIENTE, 0, 20)).extracting(Receipt::id)
                .containsExactly(1003L, 1002L);
        assertThat(adapter.findReceipts("1", ReceiptStatus.LIQUIDADA, 0, 20)).extracting(Receipt::id)
                .containsExactly(1001L);
    }

    @Test
    void paginates() {
        assertThat(adapter.findReceipts(null, null, 1, 2)).extracting(Receipt::id).containsExactly(1001L);
    }

    @Test
    void nonNumericCustomerIdReturnsNothing() {
        assertThat(adapter.findReceipts("abc", null, 0, 20)).isEmpty();
    }

    @Test
    void detailLoadsHeaderAndLinesInOrder() {
        Receipt receipt = adapter.findById(1001).orElseThrow();

        assertThat(receipt.reference()).isEqualTo("BOL-5001");
        assertThat(receipt.customerId()).isEqualTo("1");
        assertThat(receipt.status()).isEqualTo(ReceiptStatus.LIQUIDADA);
        assertThat(receipt.totalClp()).isEqualTo(300_000);
        assertThat(receipt.lines()).extracting(ReceiptLine::productCode)
                .containsExactly("G-FND-STRAT-01", "A-BOS-DS1-01");
    }

    @Test
    void unknownIdIsEmpty() {
        assertThat(adapter.findById(9999)).isEmpty();
    }

    @Test
    void preservesHistoricalReceiptsOfInactiveCustomer() {
        var receipts = adapter.findReceipts("2", null, 0, 20);

        assertThat(receipts).hasSize(1);
        Receipt detail = adapter.findById(receipts.get(0).id()).orElseThrow();
        assertThat(detail.customerId()).isEqualTo("2");
        assertThat(detail.customerName()).isEqualTo("Valentina Morales Soto");
        assertThat(detail.totalClp()).isEqualTo(45_000);
    }
}
