package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request payload carrying an opaque refresh token for rotation or server-side logout revocation.
 */
public record RefreshTokenRequestDTO(
        @NotBlank(message = "refreshToken is required")
        String refreshToken
) {
}
