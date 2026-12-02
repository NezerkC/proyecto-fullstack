package cl.duoc.sonidovivo.infrastructure.adapter.out.security;

import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import java.util.Optional;

/**
 * Resolves the {@code CLIENTE_ID} linked to an active Oracle {@code USUARIO} row.
 */
public class OracleCustomerAccountAdapter implements CustomerAccountPort {

    private final UserRepositoryPort userRepositoryPort;

    public OracleCustomerAccountAdapter(UserRepositoryPort userRepositoryPort) {
        this.userRepositoryPort = userRepositoryPort;
    }

    @Override
    public Optional<String> findCustomerIdByUsername(String username) {
        if (username == null || username.isBlank()) {
            return Optional.empty();
        }
        return userRepositoryPort.findByUsername(username.trim())
                .filter(UserAccount::isActive)
                .map(UserAccount::getCustomerId)
                .filter(id -> id != null && !id.isBlank());
    }
}
