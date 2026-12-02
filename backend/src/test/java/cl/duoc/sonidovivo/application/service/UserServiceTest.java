package cl.duoc.sonidovivo.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.CreateUserCommand;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.RegisterUserCommand;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.UpdateUserCommand;
import cl.duoc.sonidovivo.domain.exception.DuplicateUserException;
import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import cl.duoc.sonidovivo.domain.exception.UserNotFoundException;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import cl.duoc.sonidovivo.domain.port.out.PasswordHasherPort;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepositoryPort userRepositoryPort;
    @Mock
    private PasswordHasherPort passwordHasherPort;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepositoryPort, passwordHasherPort);
    }

    @Test
    @DisplayName("registerCustomerUser assigns ROLE_CLIENTE, hashes password, and saves active user")
    void registerCustomerUserHappyPath() {
        when(passwordHasherPort.hash("secreto123")).thenReturn("$2a$10$hashed");
        when(userRepositoryPort.existsByUsername("musico")).thenReturn(false);
        when(userRepositoryPort.existsByEmail("musico@correo.cl")).thenReturn(false);
        when(userRepositoryPort.save(any())).thenAnswer(inv -> {
            UserAccount arg = inv.getArgument(0);
            return UserAccount.reconstitute(
                    4L, arg.getUsername(), arg.getPasswordHash(), arg.getRole(),
                    arg.getEmail(), arg.getCustomerId(), arg.isActive()
            );
        });

        UserAccount created = userService.registerCustomerUser(
                new RegisterUserCommand("musico", EmailAddress.of("musico@correo.cl"), "secreto123")
        );

        assertEquals(4L, created.getId());
        assertEquals(UserRole.CLIENTE, created.getRole());
        assertEquals("$2a$10$hashed", created.getPasswordHash());
        assertNull(created.getCustomerId());
        assertTrue(created.isActive());
    }

    @Test
    @DisplayName("registerCustomerUser rejects duplicate username or email with DuplicateUserException")
    void registerCustomerUserRejectsDuplicates() {
        when(passwordHasherPort.hash("secreto123")).thenReturn("$2a$10$hashed");
        when(userRepositoryPort.existsByUsername("musico")).thenReturn(true);

        assertThrows(DuplicateUserException.class, () -> userService.registerCustomerUser(
                new RegisterUserCommand("musico", EmailAddress.of("musico@correo.cl"), "secreto123")
        ));
        verify(userRepositoryPort, never()).save(any());

        when(userRepositoryPort.existsByUsername("musico2")).thenReturn(false);
        when(userRepositoryPort.existsByEmail("musico@correo.cl")).thenReturn(true);

        assertThrows(DuplicateUserException.class, () -> userService.registerCustomerUser(
                new RegisterUserCommand("musico2", EmailAddress.of("musico@correo.cl"), "secreto123")
        ));
        verify(userRepositoryPort, never()).save(any());
    }

    @Test
    @DisplayName("registerCustomerUser rejects short passwords")
    void registerCustomerUserRejectsShortPassword() {
        assertThrows(InvalidDomainDataException.class, () -> userService.registerCustomerUser(
                new RegisterUserCommand("musico", EmailAddress.of("musico@correo.cl"), "12345")
        ));
        verify(userRepositoryPort, never()).save(any());
    }

    @Test
    @DisplayName("createUser persists requested role and optional customer link")
    void createUserHappyPath() {
        when(passwordHasherPort.hash("clave123")).thenReturn("$2a$10$hash");
        when(userRepositoryPort.existsByUsername("vend2")).thenReturn(false);
        when(userRepositoryPort.existsByEmail("vend2@sonidovivo.cl")).thenReturn(false);
        when(userRepositoryPort.save(any())).thenAnswer(inv -> {
            UserAccount arg = inv.getArgument(0);
            return UserAccount.reconstitute(
                    5L, arg.getUsername(), arg.getPasswordHash(), arg.getRole(),
                    arg.getEmail(), arg.getCustomerId(), arg.isActive()
            );
        });

        UserAccount created = userService.createUser(new CreateUserCommand(
                "vend2", EmailAddress.of("vend2@sonidovivo.cl"), "clave123", UserRole.VENDEDOR, "1", true
        ));

        assertEquals(UserRole.VENDEDOR, created.getRole());
        assertEquals("1", created.getCustomerId());
        assertTrue(created.isActive());
    }

    @Test
    @DisplayName("updateUser validates uniqueness, updates role/status, and preserves existing password if blank")
    void updateUserBehavior() {
        UserAccount existing = UserAccount.reconstitute(
                4L, "vend2", "$2a$10$old", UserRole.VENDEDOR, EmailAddress.of("vend2@sonidovivo.cl"), "1", true
        );
        when(userRepositoryPort.findById(4L)).thenReturn(Optional.of(existing));
        when(userRepositoryPort.existsByEmailAndIdNot("nuevo@sonidovivo.cl", 4L)).thenReturn(false);
        when(userRepositoryPort.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UserAccount updated = userService.updateUser(4L, new UpdateUserCommand(
                UserRole.ADMIN, EmailAddress.of("nuevo@sonidovivo.cl"), null, null, false
        ));

        assertEquals(UserRole.ADMIN, updated.getRole());
        assertEquals("nuevo@sonidovivo.cl", updated.getEmail().value());
        assertEquals("$2a$10$old", updated.getPasswordHash());
        assertEquals("1", updated.getCustomerId());
        assertFalse(updated.isActive());

        when(userRepositoryPort.existsByEmailAndIdNot("taken@sonidovivo.cl", 4L)).thenReturn(true);
        assertThrows(DuplicateUserException.class, () -> userService.updateUser(
                4L, new UpdateUserCommand(null, EmailAddress.of("taken@sonidovivo.cl"), null, null, null)
        ));
    }

    @Test
    @DisplayName("deactivateUser marks account inactive and throws UserNotFoundException for unknown id")
    void deactivateUserBehavior() {
        UserAccount existing = UserAccount.reconstitute(
                4L, "vend2", "$2a$10$old", UserRole.VENDEDOR, EmailAddress.of("vend2@sonidovivo.cl"), null, true
        );
        when(userRepositoryPort.findById(4L)).thenReturn(Optional.of(existing));
        when(userRepositoryPort.save(any())).thenAnswer(inv -> inv.getArgument(0));

        userService.deactivateUser(4L);

        ArgumentCaptor<UserAccount> captor = ArgumentCaptor.forClass(UserAccount.class);
        verify(userRepositoryPort).save(captor.capture());
        assertFalse(captor.getValue().isActive());

        when(userRepositoryPort.findById(99L)).thenReturn(Optional.empty());
        assertThrows(UserNotFoundException.class, () -> userService.deactivateUser(99L));
    }
}
