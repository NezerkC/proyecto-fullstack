package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import cl.duoc.sonidovivo.infrastructure.adapter.out.security.OracleCustomerAccountAdapter;
import cl.duoc.sonidovivo.infrastructure.adapter.out.security.OracleUserDetailsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Verifies Oracle {@code USUARIO} JPA mapping, {@code SEQ_USUARIO} id generation, {@link OracleUserDetailsService},
 * and {@link OracleCustomerAccountAdapter} on H2 in Oracle compatibility mode.
 */
@DataJpaTest
@Import({OracleUserRepositoryAdapter.class, OracleUserDetailsService.class, OracleCustomerAccountAdapter.class})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@TestPropertySource(properties = {
        "spring.autoconfigure.exclude="
                + "org.springframework.boot.mongodb.autoconfigure.MongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoAutoConfiguration,"
                + "org.springframework.boot.data.mongodb.autoconfigure.DataMongoRepositoriesAutoConfiguration",
        "spring.test.database.replace=none",
        "spring.datasource.url=jdbc:h2:mem:users;MODE=Oracle;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect",
        "spring.jpa.hibernate.ddl-auto=none"
})
@Sql(scripts = "/sql/users.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class OracleUserRepositoryAdapterTest {

    @Autowired
    private OracleUserRepositoryAdapter userRepositoryAdapter;
    @Autowired
    private OracleUserDetailsService userDetailsService;
    @Autowired
    private OracleCustomerAccountAdapter customerAccountAdapter;

    @Test
    void loadsSeedUsersAndCustomerLinkFromOracleTable() {
        UserDetails admin = userDetailsService.loadUserByUsername("admin");
        assertThat(admin.isEnabled()).isTrue();
        assertThat(admin.getAuthorities()).extracting("authority").containsExactly("ROLE_ADMIN");

        UserDetails cliente = userDetailsService.loadUserByUsername("usuario");
        assertThat(cliente.getAuthorities()).extracting("authority").containsExactly("ROLE_CLIENTE");
        assertThat(customerAccountAdapter.findCustomerIdByUsername("usuario")).contains("1");
        assertThat(customerAccountAdapter.findCustomerIdByUsername("admin")).isEmpty();

        assertThatThrownBy(() -> userDetailsService.loadUserByUsername("missing"))
                .isInstanceOf(UsernameNotFoundException.class);
    }

    @Test
    void savesNewUserWithSequenceAndSupportsRoleAndDeactivationUpdates() {
        UserAccount created = userRepositoryAdapter.save(UserAccount.create(
                "musico",
                "$2a$10$7aFHK8tk82ntaZ.cqSrnTuxqGTLXDcdv8X3PgObis.5t0UGMPzKeO",
                UserRole.CLIENTE,
                EmailAddress.of("musico@correo.cl"),
                null,
                true
        ));

        assertThat(created.getId()).isGreaterThanOrEqualTo(4L);
        assertThat(userRepositoryAdapter.existsByUsername("musico")).isTrue();
        assertThat(userRepositoryAdapter.existsByEmail("musico@correo.cl")).isTrue();

        created.updateProfile(UserRole.VENDEDOR, EmailAddress.of("musico2@correo.cl"), null, "1", false);
        UserAccount updated = userRepositoryAdapter.save(created);

        assertThat(updated.getRole()).isEqualTo(UserRole.VENDEDOR);
        assertThat(updated.getCustomerId()).isEqualTo("1");
        assertThat(updated.isActive()).isFalse();

        UserDetails loaded = userDetailsService.loadUserByUsername("musico");
        assertThat(loaded.isEnabled()).isFalse();
        assertThat(customerAccountAdapter.findCustomerIdByUsername("musico")).isEmpty();
    }
}
