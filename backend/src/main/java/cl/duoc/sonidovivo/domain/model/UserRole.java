package cl.duoc.sonidovivo.domain.model;

import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import java.util.Locale;

/**
 * Application authorization roles persisted in Oracle table {@code USUARIO}.
 */
public enum UserRole {
    ADMIN,
    VENDEDOR,
    CLIENTE;

    public String authority() {
        return "ROLE_" + name();
    }

    public static UserRole fromString(String rawRole) {
        if (rawRole == null || rawRole.isBlank()) {
            throw new InvalidDomainDataException("User role must not be blank");
        }
        String normalized = rawRole.trim().toUpperCase(Locale.ROOT);
        if (normalized.startsWith("ROLE_")) {
            normalized = normalized.substring("ROLE_".length());
        }
        try {
            return UserRole.valueOf(normalized);
        } catch (IllegalArgumentException ex) {
            throw new InvalidDomainDataException("Unsupported user role: " + rawRole);
        }
    }
}
