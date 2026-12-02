package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Request payload for toggling a user's active status via {@code PATCH /api/v1/admin/users/{id}/status}.
 */
public record UserStatusUpdateDTO(
        @NotNull(message = "Active flag is required")
        Boolean activo
) {
}
