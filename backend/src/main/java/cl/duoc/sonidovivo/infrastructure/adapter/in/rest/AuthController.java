package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import cl.duoc.sonidovivo.application.port.in.RefreshTokenUseCase;
import cl.duoc.sonidovivo.application.port.in.RefreshTokenUseCase.RotatedRefreshToken;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase.RegisterUserCommand;
import cl.duoc.sonidovivo.domain.exception.InvalidRefreshTokenException;
import cl.duoc.sonidovivo.domain.model.EmailAddress;
import cl.duoc.sonidovivo.domain.model.UserAccount;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.AuthResponseDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.LoginRequestDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.RefreshTokenRequestDTO;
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
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Inbound REST controller issuing short-lived JWT access tokens and opaque rotating refresh tokens
 * for login, public registration, token refresh, and server-side logout revocation.
 *
 * <p>Responsable asignado: <strong>Dylan Sandoval (@dysandoval)</strong> / <strong>Víctor Martínez (@NezerkC)</strong></p>
 * <p>Documentación y contrato: {@code docs/contracts/CONTRACT_FULLSTACK_REST.md}</p>
 */
@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Autenticación", description = "Login JWT, renovación con refresh token rotativo, logout con revocación y registro público")
public class AuthController {

    private static final String TOKEN_TYPE = "Bearer";

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserManagementUseCase userManagementUseCase;
    private final RefreshTokenUseCase refreshTokenUseCase;
    private final UserDetailsService userDetailsService;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            UserManagementUseCase userManagementUseCase,
            RefreshTokenUseCase refreshTokenUseCase,
            UserDetailsService userDetailsService
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userManagementUseCase = userManagementUseCase;
        this.refreshTokenUseCase = refreshTokenUseCase;
        this.userDetailsService = userDetailsService;
    }

    @PostMapping("/login")
    @Operation(summary = "Iniciar sesión", description = "Autentica credenciales y emite access token JWT (15 min) y refresh token opaco.")
    @ApiResponse(responseCode = "200", description = "Autenticación exitosa")
    @ApiResponse(responseCode = "400", description = "Campos inválidos")
    @ApiResponse(responseCode = "401", description = "Credenciales inválidas o usuario desactivado")
    public ResponseEntity<AuthResponseDTO> login(@Valid @RequestBody LoginRequestDTO request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password())
        );

        String username = authentication.getName();
        String token = jwtService.generateToken(username, authentication.getAuthorities());
        String refreshToken = refreshTokenUseCase.issueRefreshToken(username);
        List<String> roles = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        return ResponseEntity.ok(
                new AuthResponseDTO(token, refreshToken, TOKEN_TYPE, jwtService.getExpirationMs(), username, roles)
        );
    }

    @PostMapping("/register")
    @Operation(summary = "Registrar cliente", description = "Registra una cuenta en tabla USUARIO con rol ROLE_CLIENTE por defecto.")
    @ApiResponse(responseCode = "201", description = "Cliente registrado y tokens emitidos")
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
        String refreshToken = refreshTokenUseCase.issueRefreshToken(created.getUsername());

        return ResponseEntity.status(HttpStatus.CREATED).body(
                new AuthResponseDTO(
                        token,
                        refreshToken,
                        TOKEN_TYPE,
                        jwtService.getExpirationMs(),
                        created.getUsername(),
                        List.of(authority)
                )
        );
    }

    @PostMapping("/refresh")
    @Operation(summary = "Renovar sesión", description = "Valida el refresh token, invalida el usado (rotación) y emite un nuevo par de tokens.")
    @ApiResponse(responseCode = "200", description = "Tokens renovados exitosamente")
    @ApiResponse(responseCode = "400", description = "refreshToken ausente o vacío")
    @ApiResponse(responseCode = "401", description = "Refresh token inválido, usado, vencido, revocado o usuario desactivado")
    public ResponseEntity<AuthResponseDTO> refresh(@Valid @RequestBody RefreshTokenRequestDTO request) {
        RotatedRefreshToken rotated = refreshTokenUseCase.rotateRefreshToken(request.refreshToken());

        UserDetails userDetails;
        try {
            userDetails = userDetailsService.loadUserByUsername(rotated.username());
        } catch (UsernameNotFoundException ex) {
            refreshTokenUseCase.revokeRefreshToken(rotated.refreshToken());
            throw new InvalidRefreshTokenException("User account for refresh token no longer exists");
        }

        if (!userDetails.isEnabled()) {
            refreshTokenUseCase.revokeRefreshToken(rotated.refreshToken());
            throw new InvalidRefreshTokenException("User account is disabled");
        }

        String accessToken = jwtService.generateToken(userDetails.getUsername(), userDetails.getAuthorities());
        List<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .toList();

        return ResponseEntity.ok(
                new AuthResponseDTO(
                        accessToken,
                        rotated.refreshToken(),
                        TOKEN_TYPE,
                        jwtService.getExpirationMs(),
                        userDetails.getUsername(),
                        roles
                )
        );
    }

    @PostMapping("/logout")
    @Operation(summary = "Cerrar sesión", description = "Revoca el refresh token en Oracle impidiendo futuras renovaciones.")
    @ApiResponse(responseCode = "204", description = "Refresh token revocado")
    @ApiResponse(responseCode = "400", description = "refreshToken ausente o vacío")
    public ResponseEntity<Void> logout(@Valid @RequestBody RefreshTokenRequestDTO request) {
        refreshTokenUseCase.revokeRefreshToken(request.refreshToken());
        return ResponseEntity.noContent().build();
    }
}
