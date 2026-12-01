package cl.duoc.sonidovivo.domain.exception;

/**
 * Thrown when a requested receipt does not exist.
 */
public class ReceiptNotFoundException extends RuntimeException {

    public ReceiptNotFoundException(String message) {
        super(message);
    }
}
