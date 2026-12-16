package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import cl.duoc.sonidovivo.domain.model.RefreshToken;
import cl.duoc.sonidovivo.domain.port.out.RefreshTokenRepositoryPort;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

/**
 * Oracle JPA outbound adapter implementing {@link RefreshTokenRepositoryPort}.
 */
@Repository
public class OracleRefreshTokenRepositoryAdapter implements RefreshTokenRepositoryPort {

    private static final String REVOKED_FLAG = "S";
    private static final String ACTIVE_FLAG = "N";

    private final SpringDataOracleRefreshTokenRepository jpaRepository;

    public OracleRefreshTokenRepositoryAdapter(SpringDataOracleRefreshTokenRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public RefreshToken save(RefreshToken refreshToken) {
        OracleRefreshTokenEntity entity = toEntity(refreshToken);
        OracleRefreshTokenEntity saved = jpaRepository.saveAndFlush(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<RefreshToken> findByTokenHash(String tokenHash) {
        if (tokenHash == null || tokenHash.isBlank()) {
            return Optional.empty();
        }
        return jpaRepository.findByTokenHash(tokenHash.trim()).map(this::toDomain);
    }

    @Override
    public void revokeAllByUsername(String username) {
        if (username == null || username.isBlank()) {
            return;
        }
        List<OracleRefreshTokenEntity> activeTokens =
                jpaRepository.findByUsernameAndRevocado(username.trim(), ACTIVE_FLAG);
        if (activeTokens.isEmpty()) {
            return;
        }
        for (OracleRefreshTokenEntity entity : activeTokens) {
            entity.setRevocado(REVOKED_FLAG);
        }
        jpaRepository.saveAllAndFlush(activeTokens);
    }

    private OracleRefreshTokenEntity toEntity(RefreshToken token) {
        OracleRefreshTokenEntity entity = new OracleRefreshTokenEntity();
        if (token.getId() != null) {
            entity.setId(token.getId());
        }
        entity.setUsername(token.getUsername());
        entity.setTokenHash(token.getTokenHash());
        entity.setExpiraEn(toUtcLocalDateTime(token.getExpiresAt()));
        entity.setRevocado(token.isRevoked() ? REVOKED_FLAG : ACTIVE_FLAG);
        entity.setCreadoEn(toUtcLocalDateTime(token.getCreatedAt()));
        return entity;
    }

    private RefreshToken toDomain(OracleRefreshTokenEntity entity) {
        boolean revoked = REVOKED_FLAG.equalsIgnoreCase(entity.getRevocado());
        return RefreshToken.reconstitute(
                entity.getId(),
                entity.getUsername(),
                entity.getTokenHash(),
                toUtcInstant(entity.getExpiraEn()),
                revoked,
                toUtcInstant(entity.getCreadoEn())
        );
    }

    private static LocalDateTime toUtcLocalDateTime(Instant instant) {
        return LocalDateTime.ofInstant(instant, ZoneOffset.UTC);
    }

    private static Instant toUtcInstant(LocalDateTime dateTime) {
        return dateTime.toInstant(ZoneOffset.UTC);
    }
}
