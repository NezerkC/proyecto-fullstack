package cl.duoc.sonidovivo.application.service;

import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase;
import cl.duoc.sonidovivo.domain.exception.DuplicateUserException;
import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import cl.duoc.sonidovivo.domain.exception.UserNotFoundException;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import cl.duoc.sonidovivo.domain.port.out.PasswordHasherPort;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import java.util.List;
import java.util.Objects;

/**
 * Pure Java application service implementing user registration and RBAC account administration.
 */
public class UserService implements UserManagementUseCase {

    public static final int MIN_PASSWORD_LENGTH = 6;

    private final UserRepositoryPort userRepositoryPort;
    private final PasswordHasherPort passwordHasherPort;

    public UserService(UserRepositoryPort userRepositoryPort, PasswordHasherPort passwordHasherPort) {
        this.userRepositoryPort = Objects.requireNonNull(
                userRepositoryPort,
                "UserRepositoryPort must not be null"
        );
        this.passwordHasherPort = Objects.requireNonNull(
                passwordHasherPort,
                "PasswordHasherPort must not be null"
        );
    }

    @Override
    public UserAccount registerCustomerUser(RegisterUserCommand command) {
        if (command == null) {
            throw new InvalidDomainDataException("RegisterUserCommand must not be null");
        }
        return createAccount(
                command.username(),
                command.email(),
                command.rawPassword(),
                UserRole.CLIENTE,
                null,
                true
        );
    }

    @Override
    public List<UserAccount> listUsers() {
        return userRepositoryPort.findAll();
    }

    @Override
    public UserAccount getUserById(Long id) {
        return findExistingUser(id);
    }

    @Override
    public UserAccount createUser(CreateUserCommand command) {
        if (command == null) {
            throw new InvalidDomainDataException("CreateUserCommand must not be null");
        }
        boolean active = command.active() == null || command.active();
        return createAccount(
                command.username(),
                command.email(),
                command.rawPassword(),
                command.role(),
                command.customerId(),
                active
        );
    }

    @Override
    public UserAccount updateUser(Long id, UpdateUserCommand command) {
        if (command == null) {
            throw new InvalidDomainDataException("UpdateUserCommand must not be null");
        }
        UserAccount existing = findExistingUser(id);

        if (command.email() != null
                && userRepositoryPort.existsByEmailAndIdNot(command.email().value(), existing.getId())) {
            throw new DuplicateUserException("Email already exists: " + command.email().value());
        }

        String encodedPassword = null;
        if (command.rawPassword() != null && !command.rawPassword().isBlank()) {
            encodedPassword = hashValidatedPassword(command.rawPassword());
        }

        existing.updateProfile(
                command.role(),
                command.email(),
                encodedPassword,
                command.customerId(),
                command.active()
        );
        return userRepositoryPort.save(existing);
    }

    @Override
    public UserAccount changeActiveStatus(Long id, boolean active) {
        UserAccount existing = findExistingUser(id);
        existing.setActive(active);
        return userRepositoryPort.save(existing);
    }

    @Override
    public void deactivateUser(Long id) {
        UserAccount existing = findExistingUser(id);
        existing.deactivate();
        userRepositoryPort.save(existing);
    }

    private UserAccount createAccount(
            String username,
            EmailAddress email,
            String rawPassword,
            UserRole role,
            String customerId,
            boolean active
    ) {
        String encodedPassword = hashValidatedPassword(rawPassword);
        UserAccount candidate = UserAccount.create(username, encodedPassword, role, email, customerId, active);

        if (userRepositoryPort.existsByUsername(candidate.getUsername())) {
            throw new DuplicateUserException("Username already exists: " + candidate.getUsername());
        }
        if (userRepositoryPort.existsByEmail(candidate.getEmail().value())) {
            throw new DuplicateUserException("Email already exists: " + candidate.getEmail().value());
        }
        return userRepositoryPort.save(candidate);
    }

    private UserAccount findExistingUser(Long id) {
        if (id == null || id <= 0) {
            throw new InvalidDomainDataException("User id must be positive");
        }
        return userRepositoryPort.findById(id)
                .orElseThrow(() -> new UserNotFoundException("User not found with id: " + id));
    }

    private String hashValidatedPassword(String rawPassword) {
        if (rawPassword == null || rawPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new InvalidDomainDataException(
                    "Password must be at least " + MIN_PASSWORD_LENGTH + " characters"
            );
        }
        return passwordHasherPort.hash(rawPassword);
    }
}
