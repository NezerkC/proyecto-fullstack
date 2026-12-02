package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import cl.duoc.sonidovivo.domain.model.UserAccount;

/**
 * Safe user representation exposed by {@code /api/v1/admin/users}; never includes password hashes.
 */
public record UserResponseDTO(
        Long id,
        String username,
        String email,
        String role,
        String clienteId,
        boolean activo
) {
    public static UserResponseDTO fromDomain(UserAccount account) {
        return new UserResponseDTO(
                account.getId(),
                account.getUsername(),
                account.getEmail().value(),
                account.getRole().authority(),
                account.getCustomerId(),
                account.isActive()
        );
    }
}
