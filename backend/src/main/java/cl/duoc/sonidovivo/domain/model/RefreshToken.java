package cl.duoc.sonidovivo.domain.model;

import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import java.time.Instant;
import java.util.Objects;

/**
 * Domain entity representing a persisted refresh token identified strictly by its SHA-256 hash.
 */
public class RefreshToken {

    private final Long id;
    private final String username;
    private final String tokenHash;
    private final Instant expiresAt;
    private boolean revoked;
    private final Instant createdAt;

    private RefreshToken(
            Long id,
            String username,
            String tokenHash,
            Instant expiresAt,
            boolean revoked,
            Instant createdAt
    ) {
        if (username == null || username.isBlank()) {
            throw new InvalidDomainDataException("Refresh token username must not be blank");
        }
        if (tokenHash == null || tokenHash.isBlank()) {
            throw new InvalidDomainDataException("Refresh token hash must not be blank");
        }
        Objects.requireNonNull(expiresAt, "Refresh token expiration must not be null");
        Objects.requireNonNull(createdAt, "Refresh token creation timestamp must not be null");
        this.id = id;
        this.username = username.trim();
        this.tokenHash = tokenHash.trim();
        this.expiresAt = expiresAt;
        this.revoked = revoked;
        this.createdAt = createdAt;
    }

    public static RefreshToken create(String username, String tokenHash, Instant expiresAt, Instant createdAt) {
        return new RefreshToken(null, username, tokenHash, expiresAt, false, createdAt);
    }

    public static RefreshToken reconstitute(
            Long id,
            String username,
            String tokenHash,
            Instant expiresAt,
            boolean revoked,
            Instant createdAt
    ) {
        return new RefreshToken(id, username, tokenHash, expiresAt, revoked, createdAt);
    }

    public boolean isExpired(Instant now) {
        Objects.requireNonNull(now, "Reference instant must not be null");
        return !expiresAt.isAfter(now);
    }

    public boolean isUsable(Instant now) {
        return !revoked && !isExpired(now);
    }

    public void revoke() {
        this.revoked = true;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public boolean isRevoked() {
        return revoked;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
