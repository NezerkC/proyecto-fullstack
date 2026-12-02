package cl.duoc.sonidovivo.domain.port.out;

import cl.duoc.sonidovivo.domain.model.UserAccount;
import java.util.List;
import java.util.Optional;

/**
 * Outbound persistence port for user accounts stored in Oracle table {@code USUARIO}.
 */
public interface UserRepositoryPort {

    UserAccount save(UserAccount user);

    Optional<UserAccount> findById(Long id);

    Optional<UserAccount> findByUsername(String username);

    List<UserAccount> findAll();

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);
}
