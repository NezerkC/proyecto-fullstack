package cl.duoc.sonidovivo.application.port.in;

import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import java.util.List;

/**
 * Inbound port defining public customer registration and administrative user/role management use cases.
 */
public interface UserManagementUseCase {

    UserAccount registerCustomerUser(RegisterUserCommand command);

    List<UserAccount> listUsers();

    UserAccount getUserById(Long id);

    UserAccount createUser(CreateUserCommand command);

    UserAccount updateUser(Long id, UpdateUserCommand command);

    UserAccount changeActiveStatus(Long id, boolean active);

    void deactivateUser(Long id);

    record RegisterUserCommand(
            String username,
            EmailAddress email,
            String rawPassword
    ) {}

    record CreateUserCommand(
            String username,
            EmailAddress email,
            String rawPassword,
            UserRole role,
            String customerId,
            Boolean active
    ) {}

    record UpdateUserCommand(
            UserRole role,
            EmailAddress email,
            String rawPassword,
            String customerId,
            Boolean active
    ) {}
}
