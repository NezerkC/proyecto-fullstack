package cl.duoc.sonidovivo.infrastructure.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;

class SecurityConfigTest {

    private final SecurityConfig securityConfig = new SecurityConfig();
    private final PasswordEncoder passwordEncoder = securityConfig.passwordEncoder();

    @Test
    void buildsInMemoryUsersWhenAllPasswordsAreConfigured() {
        UserDetailsService service = securityConfig.userDetailsService(
                passwordEncoder,
                "admin", "Admin#2026",
                "vendedor", "Vend#2026",
                "usuario", "User#2026"
        );

        assertThat(passwordEncoder.matches("Admin#2026", service.loadUserByUsername("admin").getPassword())).isTrue();
        assertThat(passwordEncoder.matches("Vend#2026", service.loadUserByUsername("vendedor").getPassword())).isTrue();
        assertThat(passwordEncoder.matches("User#2026", service.loadUserByUsername("usuario").getPassword())).isTrue();
    }

    @Test
    void failsFastNamingMissingAdminPassword() {
        assertThatThrownBy(() -> securityConfig.userDetailsService(
                passwordEncoder,
                "admin", "   ",
                "vendedor", "Vend#2026",
                "usuario", "User#2026"
        ))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_PASSWORD");
    }

    @Test
    void failsFastNamingMissingVendedorPassword() {
        assertThatThrownBy(() -> securityConfig.userDetailsService(
                passwordEncoder,
                "admin", "Admin#2026",
                "vendedor", "",
                "usuario", "User#2026"
        ))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("VENDEDOR_PASSWORD");
    }

    @Test
    void failsFastNamingMissingClientePassword() {
        assertThatThrownBy(() -> securityConfig.userDetailsService(
                passwordEncoder,
                "admin", "Admin#2026",
                "vendedor", "Vend#2026",
                "usuario", null
        ))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("CLIENTE_PASSWORD");
    }
}
