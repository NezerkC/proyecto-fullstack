package cl.duoc.sonidovivo.domain.port.out;

import cl.duoc.sonidovivo.domain.model.RefreshToken;
import java.util.Optional;

/**
 * Outbound persistence port for refresh token hashes stored in Oracle.
 */
public interface RefreshTokenRepositoryPort {

    RefreshToken save(RefreshToken refreshToken);

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    void revokeAllByUsername(String username);
}
