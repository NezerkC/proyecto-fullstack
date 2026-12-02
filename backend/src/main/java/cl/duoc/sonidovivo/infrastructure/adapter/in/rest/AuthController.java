package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.RegisterUserCommand;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.AuthResponseDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.LoginRequestDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.RegisterRequestDTO;
import cl.duoc.sonidovivo.infrastructure.config.JwtService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Inbound REST controller issuing stateless JWT tokens for login and public customer registration.
 *
 * <p>Responsable asignado: <strong>Dylan Sandoval (@dysandoval)</strong></p>
 * <p>Documentación y contrato: {@code docs/contracts/CONTRACT_FULLSTACK_REST.md}</p>
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Login JWT stateless y registro público de clientes")
public class AuthController {

    private static final String TOKEN_TYPE = "Bearer";

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserManagementUseCase userManagementUseCase;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserManagementUseCase userManagementUseCase
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userManagementUseCase = userManagementUseCase;
    }

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión", description = "Autentica credenciales y emite token JWT Bearer stateless.")
    @ApiResponse(responseCode = "200", description = "Autenticación exitosa")
    @ApiResponse(responseCode = "400", description = "Campos inválidos")
    @ApiResponse(responseCode = "401", description = "Credenciales inválidas o usuario desactivado")
    public ResponseEntity<AuthResponseDTO> login(@Valid @RequestBody LoginRequestDTO request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password())
        );

        String username = authentication.getName();
        String token = jwtService.generateToken(username, authentication.getAuthorities());
        List<String> roles = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        return ResponseEntity.ok(
                new AuthResponseDTO(token, TOKEN_TYPE, jwtService.getExpirationMs(), username, roles)
        );
    }

    @PostMapping("/register")
    @Operation(summary = "Registrar cliente", description = "Registra una cuenta en tabla USUARIO con rol ROLE_CLIENTE por defecto.")
    @ApiResponse(responseCode = "201", description = "Cliente registrado y JWT emitido")
    @ApiResponse(responseCode = "400", description = "Datos inválidos")
    @ApiResponse(responseCode = "409", description = "Usuario o correo ya registrado")
    public ResponseEntity<AuthResponseDTO> register(@Valid @RequestBody RegisterRequestDTO request) {
        UserAccount created = userManagementUseCase.registerCustomerUser(
                new RegisterUserCommand(
                        request.username(),
                        EmailAddress.of(request.email()),
                        request.password()
                )
        );

        String authority = created.getRole().authority();
        String token = jwtService.generateToken(
                created.getUsername(),
                List.of(new SimpleGrantedAuthority(authority))
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(
                new AuthResponseDTO(
                        token,
                        TOKEN_TYPE,
                        jwtService.getExpirationMs(),
                        created.getUsername(),
                        List.of(authority)
                )
        );
    }
}
