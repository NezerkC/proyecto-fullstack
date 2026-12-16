package cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto;

import java.util.List;

/**
 * JWT authentication response returned upon successful login, registration, or token refresh.
 */
public record AuthResponseDTO(
        String token,
        String refreshToken,
        String tokenType,
        long expiresInMs,
        String username,
        List<String> roles
) {
}
