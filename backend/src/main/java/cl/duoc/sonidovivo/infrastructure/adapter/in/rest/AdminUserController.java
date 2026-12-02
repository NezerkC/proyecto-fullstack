package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.CreateUserCommand;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.UpdateUserCommand;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.domain.model.UserRole;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.UserCreateRequestDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.UserResponseDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.UserStatusUpdateDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.UserUpdateRequestDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Administrative REST controller managing persisted Oracle {@code USUARIO} accounts and RBAC roles.
 */
@RestController
@RequestMapping("/api/v1/admin/users")
@Tag(name = "Administración de Usuarios", description = "CRUD administrativo de cuentas y roles RBAC (solo ROLE_ADMIN)")
public class AdminUserController {

    private static final String BASE_PATH = "/api/v1/admin/users/";

    private final UserManagementUseCase userManagementUseCase;

    public AdminUserController(UserManagementUseCase userManagementUseCase) {
        this.userManagementUseCase = userManagementUseCase;
    }

    @GetMapping
    @Operation(summary = "Listar usuarios", description = "Retorna todas las cuentas registradas sin exponer hashes de contraseña.")
    @ApiResponse(responseCode = "200", description = "Listado de cuentas")
    @ApiResponse(responseCode = "403", description = "Acceso restringido a ROLE_ADMIN")
    public ResponseEntity<List<UserResponseDTO>> listUsers() {
        List<UserResponseDTO> users = userManagementUseCase.listUsers().stream()
                .map(UserResponseDTO::fromDomain)
                .toList();
        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle de usuario", description = "Obtiene una cuenta de usuario por su ID.")
    @ApiResponse(responseCode = "200", description = "Cuenta encontrada")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public ResponseEntity<UserResponseDTO> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(UserResponseDTO.fromDomain(userManagementUseCase.getUserById(id)));
    }

    @PostMapping
    @Operation(summary = "Crear usuario", description = "Crea una cuenta persistida en Oracle con contraseña cifrada BCrypt.")
    @ApiResponse(responseCode = "201", description = "Cuenta creada")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "409", description = "Usuario o correo duplicado")
    public ResponseEntity<UserResponseDTO> createUser(@Valid @RequestBody UserCreateRequestDTO request) {
        CreateUserCommand command = new CreateUserCommand(
                request.username(),
                EmailAddress.of(request.email()),
                request.password(),
                UserRole.fromString(request.role()),
                request.clienteId(),
                request.activo()
        );
        UserAccount created = userManagementUseCase.createUser(command);
        return ResponseEntity
                .created(URI.create(BASE_PATH + created.getId()))
                .body(UserResponseDTO.fromDomain(created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Actualizar usuario", description = "Actualiza rol, correo, cliente vinculado o estado de una cuenta.")
    @ApiResponse(responseCode = "200", description = "Cuenta actualizada")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    @ApiResponse(responseCode = "409", description = "Correo duplicado")
    public ResponseEntity<UserResponseDTO> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody UserUpdateRequestDTO request
    ) {
        UpdateUserCommand command = new UpdateUserCommand(
                request.role() != null && !request.role().isBlank() ? UserRole.fromString(request.role()) : null,
                request.email() != null && !request.email().isBlank() ? EmailAddress.of(request.email()) : null,
                request.password(),
                request.clienteId(),
                request.activo()
        );
        return ResponseEntity.ok(UserResponseDTO.fromDomain(userManagementUseCase.updateUser(id, command)));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Activar/desactivar usuario", description = "Cambia el flag activo ('S'/'N') de una cuenta.")
    @ApiResponse(responseCode = "200", description = "Estado actualizado")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public ResponseEntity<UserResponseDTO> updateStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserStatusUpdateDTO request
    ) {
        return ResponseEntity.ok(
                UserResponseDTO.fromDomain(userManagementUseCase.changeActiveStatus(id, request.activo()))
        );
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Desactivar usuario", description = "Baja lógica de cuenta en Oracle (activo = 'N').")
    @ApiResponse(responseCode = "204", description = "Cuenta desactivada")
    @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    public ResponseEntity<Void> deactivateUser(@PathVariable Long id) {
        userManagementUseCase.deactivateUser(id);
        return ResponseEntity.noContent().build();
    }
}
