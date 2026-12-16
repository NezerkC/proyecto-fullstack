package cl.duoc.sonidovivo.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cl.duoc.sonidovivo.application.port.in.RefreshTokenUseCase.RotatedRefreshToken;
import cl.duoc.sonidovivo.domain.exception.InvalidRefreshTokenException;
import cl.duoc.sonidovivo.domain.model.RefreshToken;
import cl.duoc.sonidovivo.domain.port.out.RefreshTokenRepositoryPort;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;

class RefreshTokenServiceTest {

    private static final long SEVEN_DAYS_MS = 604_800_000L;

    private static final class InMemoryRefreshTokenRepository implements RefreshTokenRepositoryPort {
        private final AtomicLong seq = new AtomicLong(1);
        private final Map<String, RefreshToken> byHash = new HashMap<>();

        @Override
        public RefreshToken save(RefreshToken token) {
            Long id = token.getId() != null ? token.getId() : seq.getAndIncrement();
            RefreshToken stored = RefreshToken.reconstitute(
                    id,
                    token.getUsername(),
                    token.getTokenHash(),
                    token.getExpiresAt(),
                    token.isRevoked(),
                    token.getCreatedAt()
            );
            byHash.put(stored.getTokenHash(), stored);
            return stored;
        }

        @Override
        public Optional<RefreshToken> findByTokenHash(String tokenHash) {
            return Optional.ofNullable(byHash.get(tokenHash));
        }

        @Override
        public void revokeAllByUsername(String username) {
            byHash.values().stream()
                    .filter(t -> t.getUsername().equals(username))
                    .forEach(RefreshToken::revoke);
        }

        Map<String, RefreshToken> allStored() {
            return Map.copyOf(byHash);
        }
    }

    @Test
    void issuePersistsOnlySha256HashNeverRawToken() {
        InMemoryRefreshTokenRepository repo = new InMemoryRefreshTokenRepository();
        Instant fixedNow = Instant.parse("2026-12-16T18:00:00Z");
        RefreshTokenService service = new RefreshTokenService(repo, SEVEN_DAYS_MS, Clock.fixed(fixedNow, ZoneOffset.UTC));

        String rawToken = service.issueRefreshToken("admin");

        assertThat(rawToken).isNotBlank();
        assertThat(repo.allStored()).hasSize(1);
        RefreshToken saved = repo.allStored().values().iterator().next();
        assertThat(saved.getTokenHash()).isNotEqualTo(rawToken);
        assertThat(saved.getTokenHash()).isEqualTo(RefreshTokenService.sha256Hex(rawToken));
        assertThat(saved.getTokenHash()).hasSize(64);
        assertThat(saved.getUsername()).isEqualTo("admin");
        assertThat(saved.isRevoked()).isFalse();
        assertThat(saved.getExpiresAt()).isEqualTo(fixedNow.plusMillis(SEVEN_DAYS_MS));
    }

    @Test
    void rotateIssuesNewTokenAndInvalidatesUsedToken() {
        InMemoryRefreshTokenRepository repo = new InMemoryRefreshTokenRepository();
        Instant now = Instant.parse("2026-12-16T18:00:00Z");
        RefreshTokenService service = new RefreshTokenService(repo, SEVEN_DAYS_MS, Clock.fixed(now, ZoneOffset.UTC));

        String first = service.issueRefreshToken("admin");
        RotatedRefreshToken rotated = service.rotateRefreshToken(first);

        assertThat(rotated.username()).isEqualTo("admin");
        assertThat(rotated.refreshToken()).isNotBlank().isNotEqualTo(first);

        // Reusing the first token fails AND revokes the replacement token (compromise detection)
        assertThatThrownBy(() -> service.rotateRefreshToken(first))
                .isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotateRefreshToken(rotated.refreshToken()))
                .isInstanceOf(InvalidRefreshTokenException.class);
    }

    @Test
    void expiredRefreshTokenIsRejected() {
        InMemoryRefreshTokenRepository repo = new InMemoryRefreshTokenRepository();
        Instant issuedAt = Instant.parse("2026-12-01T00:00:00Z");
        RefreshTokenService issuer = new RefreshTokenService(repo, 60_000L, Clock.fixed(issuedAt, ZoneOffset.UTC));
        String raw = issuer.issueRefreshToken("usuario");

        Instant afterExpiry = issuedAt.plusSeconds(120);
        RefreshTokenService validator = new RefreshTokenService(repo, 60_000L, Clock.fixed(afterExpiry, ZoneOffset.UTC));

        assertThatThrownBy(() -> validator.rotateRefreshToken(raw))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void revokedTokenAfterLogoutCannotBeRenewed() {
        InMemoryRefreshTokenRepository repo = new InMemoryRefreshTokenRepository();
        Instant now = Instant.parse("2026-12-16T18:00:00Z");
        RefreshTokenService service = new RefreshTokenService(repo, SEVEN_DAYS_MS, Clock.fixed(now, ZoneOffset.UTC));

        String raw = service.issueRefreshToken("vendedor");
        service.revokeRefreshToken(raw);

        assertThatThrownBy(() -> service.rotateRefreshToken(raw))
                .isInstanceOf(InvalidRefreshTokenException.class)
                .hasMessageContaining("revoked");
    }

    @Test
    void unknownOrBlankTokenIsRejected() {
        InMemoryRefreshTokenRepository repo = new InMemoryRefreshTokenRepository();
        RefreshTokenService service = new RefreshTokenService(repo, SEVEN_DAYS_MS);

        assertThatThrownBy(() -> service.rotateRefreshToken("non-existent-token"))
                .isInstanceOf(InvalidRefreshTokenException.class);
        assertThatThrownBy(() -> service.rotateRefreshToken("   "))
                .isInstanceOf(InvalidRefreshTokenException.class);
    }
}
