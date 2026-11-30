package cl.duoc.sonidovivo.domain.exception;

/**
 * Thrown when a customer tries to read a receipt that is not their own.
 */
public class ReceiptAccessDeniedException extends RuntimeException {

    public ReceiptAccessDeniedException(String message) {
        super(message);
    }
}
