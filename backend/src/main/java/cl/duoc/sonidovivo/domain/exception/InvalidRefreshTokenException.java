package cl.duoc.sonidovivo.domain.exception;

/**
 * Domain exception raised when a refresh token is missing, unknown, expired, or revoked/already used.
 */
public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException(String message) {
        super(message);
    }
}
