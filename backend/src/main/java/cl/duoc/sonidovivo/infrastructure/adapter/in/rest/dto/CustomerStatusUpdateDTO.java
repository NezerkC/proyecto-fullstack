package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Request DTO for activating or deactivating an existing Oracle customer.
 */
public record CustomerStatusUpdateDTO(
        @NotNull(message = "Active flag is required")
        Boolean activo
) {
}
