package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import cl.duoc.sonidovivo.domain.exception.InvalidDomainDataException;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import java.util.List;
import java.util.Optional;
import org.springframework.stereotype.Repository;

/**
 * Oracle JPA outbound adapter implementing {@link UserRepositoryPort}.
 */
@Repository
public class OracleUserRepositoryAdapter implements UserRepositoryPort {

    private static final String ACTIVE_FLAG = "S";
    private static final String INACTIVE_FLAG = "N";

    private final SpringDataOracleUserRepository jpaRepository;

    public OracleUserRepositoryAdapter(SpringDataOracleUserRepository jpaRepository) {
        this.jpaRepository = jpaRepository;
    }

    @Override
    public UserAccount save(UserAccount user) {
        OracleUserEntity entity = toEntity(user);
        OracleUserEntity saved = jpaRepository.saveAndFlush(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<UserAccount> findById(Long id) {
        return jpaRepository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<UserAccount> findByUsername(String username) {
        if (username == null || username.isBlank()) {
            return Optional.empty();
        }
        return jpaRepository.findByUsername(username.trim()).map(this::toDomain);
    }

    @Override
    public List<UserAccount> findAll() {
        return jpaRepository.findAllByOrderByIdAsc().stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public boolean existsByUsername(String username) {
        return username != null && jpaRepository.existsByUsername(username.trim());
    }

    @Override
    public boolean existsByEmail(String email) {
        return email != null && jpaRepository.existsByEmail(email.trim());
    }

    @Override
    public boolean existsByEmailAndIdNot(String email, Long id) {
        return email != null && id != null && jpaRepository.existsByEmailAndIdNot(email.trim(), id);
    }

    private OracleUserEntity toEntity(UserAccount user) {
        OracleUserEntity entity = new OracleUserEntity();
        if (user.getId() != null) {
            entity.setId(user.getId());
        }
        entity.setUsername(user.getUsername());
        entity.setPassword(user.getPasswordHash());
        entity.setRole(user.getRole().name());
        entity.setEmail(user.getEmail().value());
        entity.setClienteId(parseCustomerId(user.getCustomerId()));
        entity.setActivo(user.isActive() ? ACTIVE_FLAG : INACTIVE_FLAG);
        return entity;
    }

    private UserAccount toDomain(OracleUserEntity entity) {
        String customerId = entity.getClienteId() == null ? null : String.valueOf(entity.getClienteId());
        boolean active = ACTIVE_FLAG.equalsIgnoreCase(entity.getActivo());
        return UserAccount.reconstitute(
                entity.getId(),
                entity.getUsername(),
                entity.getPassword(),
                UserRole.fromString(entity.getRole()),
                EmailAddress.of(entity.getEmail()),
                customerId,
                active
        );
    }

    private static Long parseCustomerId(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return Long.parseLong(raw.trim());
        } catch (NumberFormatException ex) {
            throw new InvalidDomainDataException("Customer id must be numeric: " + raw);
        }
    }
}
