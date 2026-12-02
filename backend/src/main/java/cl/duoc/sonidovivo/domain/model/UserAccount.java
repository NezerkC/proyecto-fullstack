package cl.duoc.sonidovivo.domain.model;

import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Domain aggregate representing an authenticated system account backed by Oracle table {@code USUARIO}.
 */
public final class UserAccount {

    public static final String USERNAME_REGEX = "^[a-zA-Z0-9._-]{3,50}$";
    private static final Pattern USERNAME_PATTERN = Pattern.compile(USERNAME_REGEX);

    private final Long id;
    private final String username;
    private String passwordHash;
    private UserRole role;
    private EmailAddress email;
    private String customerId;
    private boolean active;

    private UserAccount(
            Long id,
            String username,
            String passwordHash,
            UserRole role,
            EmailAddress email,
            String customerId,
            boolean active
    ) {
        this.id = id;
        this.username = validateUsername(username);
        this.passwordHash = requireNonBlank(passwordHash, "Password hash");
        this.role = Objects.requireNonNull(role, "User role must not be null");
        this.email = Objects.requireNonNull(email, "Email must not be null");
        this.customerId = normalizeCustomerId(customerId);
        this.active = active;
    }

    public static UserAccount create(
            String username,
            String passwordHash,
            UserRole role,
            EmailAddress email,
            String customerId,
            boolean active
    ) {
        return new UserAccount(null, username, passwordHash, role, email, customerId, active);
    }

    public static UserAccount reconstitute(
            Long id,
            String username,
            String passwordHash,
            UserRole role,
            EmailAddress email,
            String customerId,
            boolean active
    ) {
        if (id == null || id <= 0) {
            throw new InvalidDomainDataException("Reconstituted user account must have a positive id");
        }
        return new UserAccount(id, username, passwordHash, role, email, customerId, active);
    }

    public void updateProfile(
            UserRole newRole,
            EmailAddress newEmail,
            String newPasswordHash,
            String newCustomerId,
            Boolean newActive
    ) {
        if (newRole != null) {
            this.role = newRole;
        }
        if (newEmail != null) {
            this.email = newEmail;
        }
        if (newPasswordHash != null && !newPasswordHash.isBlank()) {
            this.passwordHash = newPasswordHash;
        }
        if (newCustomerId != null) {
            this.customerId = normalizeCustomerId(newCustomerId);
        }
        if (newActive != null) {
            this.active = newActive;
        }
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public void deactivate() {
        this.active = false;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public UserRole getRole() {
        return role;
    }

    public EmailAddress getEmail() {
        return email;
    }

    public String getCustomerId() {
        return customerId;
    }

    public boolean isActive() {
        return active;
    }

    private static String validateUsername(String raw) {
        String trimmed = requireNonBlank(raw, "Username");
        if (!USERNAME_PATTERN.matcher(trimmed).matches()) {
            throw new InvalidDomainDataException(
                    "Username must contain 3 to 50 alphanumeric, '.', '_' or '-' characters: " + raw
            );
        }
        return trimmed;
    }

    private static String requireNonBlank(String value, String fieldName) {
        if (value == null || value.isBlank()) {
            throw new InvalidDomainDataException(fieldName + " must not be blank");
        }
        return value.trim();
    }

    private static String normalizeCustomerId(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        String trimmed = raw.trim();
        try {
            long parsed = Long.parseLong(trimmed);
            if (parsed <= 0) {
                throw new InvalidDomainDataException("Customer id must be positive: " + raw);
            }
            return trimmed;
        } catch (NumberFormatException ex) {
            throw new InvalidDomainDataException("Customer id must be numeric: " + raw);
        }
    }
}
