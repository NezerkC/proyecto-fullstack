package cl.duoc.sonidovivo.domain.port.out;

/**
 * Outbound cryptographic port for hashing raw user passwords without leaking Spring Security into domain/application.
 */
public interface PasswordHasherPort {

    String hash(String rawPassword);
}
