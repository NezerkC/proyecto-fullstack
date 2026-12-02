package cl.duoc.sonidovivo.infrastructure.adapter.out.security;

import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

/**
 * Spring Security {@link UserDetailsService} backed by Oracle table {@code USUARIO}.
 */
public class OracleUserDetailsService implements UserDetailsService {

    private final UserRepositoryPort userRepositoryPort;

    public OracleUserDetailsService(UserRepositoryPort userRepositoryPort) {
        this.userRepositoryPort = userRepositoryPort;
    }

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        if (username == null || username.isBlank()) {
            throw new UsernameNotFoundException("Username must not be blank");
        }
        UserAccount account = userRepositoryPort.findByUsername(username.trim())
                .orElseThrow(() -> new UsernameNotFoundException("User not found: " + username));

        return User.builder()
                .username(account.getUsername())
                .password(account.getPasswordHash())
                .authorities(account.getRole().authority())
                .disabled(!account.isActive())
                .build();
    }
}
