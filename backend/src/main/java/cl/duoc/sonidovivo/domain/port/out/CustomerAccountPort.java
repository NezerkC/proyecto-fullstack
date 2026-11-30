package cl.duoc.sonidovivo.domain.port.out;

import java.util.Optional;

/**
 * Outbound port resolving which Oracle customer an application account belongs to.
 */
public interface CustomerAccountPort {

    /** @return the {@code ID_CLIENTE} linked to the username, or empty when the account has no customer */
    Optional<String> findCustomerIdByUsername(String username);
}
