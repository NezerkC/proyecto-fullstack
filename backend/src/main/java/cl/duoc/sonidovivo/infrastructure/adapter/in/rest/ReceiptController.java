package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase;
import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase.Requester;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.ReceiptDetailDTO;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.ReceiptSummaryDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.Set;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Inbound REST controller for receipt queries. The account comes from the validated JWT, never from a
 * request parameter, so a customer cannot ask for someone else's list.
 */
@RestController
@RequestMapping("/api/v1/boletas")
@Tag(name = "Boletas", description = "Consulta de boletas emitidas (Oracle VENTA y DETALLE_VENTA)")
public class ReceiptController {

    private static final Set<String> STAFF_ROLES = Set.of("ROLE_ADMIN", "ROLE_VENDEDOR");

    private final ReceiptQueryUseCase receiptQueryUseCase;

    public ReceiptController(ReceiptQueryUseCase receiptQueryUseCase) {
        this.receiptQueryUseCase = receiptQueryUseCase;
    }

    @GetMapping
    @Operation(summary = "Listar boletas",
            description = "ADMIN y VENDEDOR ven todas; CLIENTE solo las propias. Las más nuevas primero.")
    @ApiResponse(responseCode = "200", description = "Lista de cabeceras (puede estar vacía)")
    @ApiResponse(responseCode = "400", description = "Paginación o estado inválido")
    @ApiResponse(responseCode = "401", description = "Sin token válido")
    public ResponseEntity<List<ReceiptSummaryDTO>> listReceipts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String estado,
            Authentication authentication
    ) {
        ReceiptStatus status = (estado == null || estado.isBlank()) ? null : ReceiptStatus.fromString(estado);

        List<ReceiptSummaryDTO> receipts = receiptQueryUseCase
                .listReceipts(toRequester(authentication), status, page, size)
                .stream()
                .map(ReceiptSummaryDTO::fromDomain)
                .toList();
        return ResponseEntity.ok(receipts);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalle de una boleta", description = "El id es el ID_VENTA que entrega el listado.")
    @ApiResponse(responseCode = "200", description = "Cabecera y líneas de la boleta")
    @ApiResponse(responseCode = "401", description = "Sin token válido")
    @ApiResponse(responseCode = "403", description = "La boleta es de otro cliente")
    @ApiResponse(responseCode = "404", description = "La boleta no existe")
    public ResponseEntity<ReceiptDetailDTO> getReceipt(@PathVariable long id, Authentication authentication) {
        return ResponseEntity.ok(ReceiptDetailDTO.fromDomain(
                receiptQueryUseCase.getReceipt(toRequester(authentication), id)
        ));
    }

    private static Requester toRequester(Authentication authentication) {
        boolean canViewAll = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(STAFF_ROLES::contains);
        return new Requester(authentication.getName(), canViewAll);
    }
}
