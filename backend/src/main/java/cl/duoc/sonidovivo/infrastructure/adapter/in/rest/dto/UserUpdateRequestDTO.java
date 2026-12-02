package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Administrative request payload for updating role, email, customer link, password, or active state.
 */
public record UserUpdateRequestDTO(
        @Pattern(
                regexp = "^(?i)(ROLE_)?(ADMIN|VENDEDOR|CLIENTE)$",
                message = "Role must be ADMIN, VENDEDOR, or CLIENTE"
        )
        String role,

        @Email(message = "Email must be valid")
        @Size(max = 254, message = "Email must not exceed 254 characters")
        String email,

        @Size(min = 6, max = 100, message = "Password must be between 6 and 100 characters")
        String password,

        String clienteId,
        Boolean activo
) {
}
