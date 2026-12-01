package cl.duoc.sonidovivo.infrastructure.adapter.out.security;

import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import java.util.Optional;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Temporary account-to-customer link while the users are the fixed in-memory ones: only the configured
 * ROLE_CLIENTE account is tied to a row of {@code CLIENTE}.
 *
 * <p>When the {@code USUARIO} table exists (issue #1), replace this class with an adapter that reads
 * its {@code CLIENTE_ID}; nothing else has to change.</p>
 */
@Component
public class ConfiguredCustomerAccountAdapter implements CustomerAccountPort {

    private final String clienteUsername;
    private final String clienteCustomerId;

    public ConfiguredCustomerAccountAdapter(
            @Value("${app.security.cliente-username:${CLIENTE_USERNAME:usuario}}") String clienteUsername,
            @Value("${app.security.cliente-customer-id:${CLIENTE_CUSTOMER_ID:1}}") String clienteCustomerId
    ) {
        this.clienteUsername = clienteUsername;
        this.clienteCustomerId = clienteCustomerId;
    }

    @Override
    public Optional<String> findCustomerIdByUsername(String username) {
        if (username == null || !username.equals(clienteUsername)
                || clienteCustomerId == null || clienteCustomerId.isBlank()) {
            return Optional.empty();
        }
        return Optional.of(clienteCustomerId.trim());
    }
}
