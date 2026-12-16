package cl.duoc.sonidovivo.application.port.in;

/**
 * Inbound application use case managing opaque refresh token issuance, rotation, and revocation.
 */
public interface RefreshTokenUseCase {

    /**
     * Generates a cryptographically random opaque refresh token, persists only its SHA-256 hash,
     * and returns the raw token to be delivered once to the client.
     */
    String issueRefreshToken(String username);

    /**
     * Validates an opaque refresh token, revokes the used token, and issues a fresh replacement token.
     * Throws {@link cl.duoc.sonidovivo.domain.exception.InvalidRefreshTokenException} if invalid,
     * expired, already used, or revoked.
     */
    RotatedRefreshToken rotateRefreshToken(String rawRefreshToken);

    /**
     * Revokes the given refresh token so it can no longer be used to renew sessions.
     */
    void revokeRefreshToken(String rawRefreshToken);

    record RotatedRefreshToken(String username, String refreshToken) {
    }
}
