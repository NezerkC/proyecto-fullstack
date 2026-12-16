package cl.duoc.sonidovivo.application.service;

import cl.duoc.sonidovivo.application.port.in.RefreshTokenUseCase;
import cl.duoc.sonidovivo.domain.exception.InvalidRefreshTokenException;
import cl.duoc.sonidovivo.domain.model.RefreshToken;
import cl.duoc.sonidovivo.domain.port.out.RefreshTokenRepositoryPort;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Objects;

/**
 * Pure Java application service implementing opaque refresh tokens backed by SHA-256 hashes,
 * single-use rotation with reuse detection, and server-side logout revocation.
 */
public class RefreshTokenService implements RefreshTokenUseCase {

    private static final int TOKEN_BYTE_LENGTH = 32;

    private final RefreshTokenRepositoryPort repositoryPort;
    private final long refreshExpirationMs;
    private final Clock clock;
    private final SecureRandom secureRandom = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepositoryPort repositoryPort, long refreshExpirationMs) {
        this(repositoryPort, refreshExpirationMs, Clock.systemUTC());
    }

    public RefreshTokenService(RefreshTokenRepositoryPort repositoryPort, long refreshExpirationMs, Clock clock) {
        this.repositoryPort = Objects.requireNonNull(repositoryPort, "RefreshTokenRepositoryPort must not be null");
        if (refreshExpirationMs <= 0) {
            throw new IllegalArgumentException("refreshExpirationMs must be positive");
        }
        this.refreshExpirationMs = refreshExpirationMs;
        this.clock = Objects.requireNonNull(clock, "Clock must not be null");
    }

    @Override
    public String issueRefreshToken(String username) {
        if (username == null || username.isBlank()) {
            throw new InvalidRefreshTokenException("Cannot issue refresh token for blank username");
        }
        String rawToken = generateOpaqueToken();
        String hash = sha256Hex(rawToken);
        Instant now = clock.instant();
        Instant expiresAt = now.plusMillis(refreshExpirationMs);

        repositoryPort.save(RefreshToken.create(username.trim(), hash, expiresAt, now));
        return rawToken;
    }

    @Override
    public RotatedRefreshToken rotateRefreshToken(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidRefreshTokenException("Refresh token is invalid or missing");
        }
        String hash = sha256Hex(rawRefreshToken.trim());
        RefreshToken existing = repositoryPort.findByTokenHash(hash)
                .orElseThrow(() -> new InvalidRefreshTokenException("Refresh token is invalid"));

        if (existing.isRevoked()) {
            // Reuse of a rotated/revoked token may indicate compromise: invalidate all active tokens for user
            repositoryPort.revokeAllByUsername(existing.getUsername());
            throw new InvalidRefreshTokenException("Refresh token has already been used or revoked");
        }

        Instant now = clock.instant();
        if (existing.isExpired(now)) {
            existing.revoke();
            repositoryPort.save(existing);
            throw new InvalidRefreshTokenException("Refresh token has expired");
        }

        existing.revoke();
        repositoryPort.save(existing);

        String replacement = issueRefreshToken(existing.getUsername());
        return new RotatedRefreshToken(existing.getUsername(), replacement);
    }

    @Override
    public void revokeRefreshToken(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        String hash = sha256Hex(rawRefreshToken.trim());
        repositoryPort.findByTokenHash(hash).ifPresent(token -> {
            if (!token.isRevoked()) {
                token.revoke();
                repositoryPort.save(token);
            }
        });
    }

    private String generateOpaqueToken() {
        byte[] bytes = new byte[TOKEN_BYTE_LENGTH];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public static String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm not available", ex);
        }
    }
}
