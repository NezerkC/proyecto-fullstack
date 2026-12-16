package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Spring Data JPA repository for Oracle {@code REFRESH_TOKEN} table.
 */
public interface SpringDataOracleRefreshTokenRepository extends JpaRepository<OracleRefreshTokenEntity, Long> {

    Optional<OracleRefreshTokenEntity> findByTokenHash(String tokenHash);

    List<OracleRefreshTokenEntity> findByUsernameAndRevocado(String username, String revocado);
}
