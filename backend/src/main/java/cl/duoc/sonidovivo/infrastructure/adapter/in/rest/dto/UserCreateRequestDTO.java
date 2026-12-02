package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import cl.duoc.sonidovivo.domain.model.UserAccount;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Administrative request payload for creating a persisted user account.
 */
public record UserCreateRequestDTO(
        @NotBlank(message = "Username is required")
        @Pattern(
                regexp = UserAccount.USERNAME_REGEX,
                message = "Username must contain 3 to 50 alphanumeric, '.', '_' or '-' characters"
        )
        String username,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 254, message = "Email must not exceed 254 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 6, max = 100, message = "Password must be between 6 and 100 characters")
        String password,

        @NotBlank(message = "Role is required")
        @Pattern(
                regexp = "^(?i)(ROLE_)?(ADMIN|VENDEDOR|CLIENTE)$",
                message = "Role must be ADMIN, VENDEDOR, or CLIENTE"
        )
        String role,

        String clienteId,
        Boolean activo
) {
}
