package cl.duoc.sonidovivo.domain.exception;

/**
 * Thrown when a requested user account does not exist in Oracle.
 */
public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException(String message) {
        super(message);
    }
}
