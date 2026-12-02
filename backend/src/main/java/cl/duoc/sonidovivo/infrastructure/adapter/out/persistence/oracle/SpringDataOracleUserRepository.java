package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for {@link OracleUserEntity}.
 */
public interface SpringDataOracleUserRepository extends JpaRepository<OracleUserEntity, Long> {

    Optional<OracleUserEntity> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, Long id);

    List<OracleUserEntity> findAllByOrderByIdAsc();
}
