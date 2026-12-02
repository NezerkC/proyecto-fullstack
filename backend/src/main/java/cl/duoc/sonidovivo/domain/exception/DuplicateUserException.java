package cl.duoc.sonidovivo.domain.exception;

/**
 * Thrown when attempting to register or update a user with a conflicting username or email.
 */
public class DuplicateUserException extends RuntimeException {

    public DuplicateUserException(String message) {
        super(message);
    }

    public DuplicateUserException(String message, Throwable cause) {
        super(message, cause);
    }
}
