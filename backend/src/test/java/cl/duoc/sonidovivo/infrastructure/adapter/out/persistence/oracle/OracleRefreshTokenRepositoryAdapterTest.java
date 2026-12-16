package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import static org.assertj.core.api.Assertions.assertThat;

import cl.duoc.sonidovivo.application.service.RefreshTokenService;
import cl.duoc.sonidovivo.domain.model.RefreshToken;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Verifies Oracle {@code REFRESH_TOKEN} JPA mapping and {@code SEQ_REFRESH_TOKEN} generation
 * on H2 in Oracle compatibility mode.
 */
@DataJpaTest
@Import(OracleRefreshTokenRepositoryAdapter.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@TestPropertySource(properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.mongodb.autoconfigure.MongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoRepositoriesAutoConfiguration",
        "spring.test.database.replace=none",
        "spring.datasource.url=jdbc:h2:mem:refresh_tokens;MODE=Oracle;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=none"
})
@Sql(scripts = "/sql/refresh_tokens.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class OracleRefreshTokenRepositoryAdapterTest {

    @Autowired
    private OracleRefreshTokenRepositoryAdapter repositoryAdapter;

    @Test
    void persistsSha256HashFindsByHashAndRevokesTokens() {
        Instant now = Instant.now().truncatedTo(ChronoUnit.SECONDS);
        String hash1 = RefreshTokenService.sha256Hex("raw-token-one");
        String hash2 = RefreshTokenService.sha256Hex("raw-token-two");

        RefreshToken saved1 = repositoryAdapter.save(
                RefreshToken.create("admin", hash1, now.plusSeconds(3600), now)
        );
        RefreshToken saved2 = repositoryAdapter.save(
                RefreshToken.create("admin", hash2, now.plusSeconds(3600), now)
        );

        assertThat(saved1.getId()).isNotNull();
        assertThat(saved2.getId()).isGreaterThan(saved1.getId());
        assertThat(repositoryAdapter.findByTokenHash(hash1))
                .isPresent()
                .get()
                .satisfies(found -> {
                    assertThat(found.getUsername()).isEqualTo("admin");
                    assertThat(found.getTokenHash()).isEqualTo(hash1);
                    assertThat(found.isRevoked()).isFalse();
                });

        repositoryAdapter.revokeAllByUsername("admin");

        assertThat(repositoryAdapter.findByTokenHash(hash1)).get().extracting(RefreshToken::isRevoked).isEqualTo(true);
        assertThat(repositoryAdapter.findByTokenHash(hash2)).get().extracting(RefreshToken::isRevoked).isEqualTo(true);
    }
}
