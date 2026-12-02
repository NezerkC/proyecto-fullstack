package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import cl.duoc.sonidovivo.application.port.in.ProductUseCase;
import cl.duoc.sonidovivo.domain.model.Category;
import cl.duoc.sonidovivo.domain.model.Product;
import cl.duoc.sonidovivo.domain.model.ProductCode;
import cl.duoc.sonidovivo.domain.model.ProductStatus;
import cl.duoc.sonidovivo.infrastructure.adapter.in.rest.dto.ProductResponseDTO;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Versioned v2 public catalog REST controller supporting pagination, category filtering, text search, and active-by-default visibility.
 */
@RestController
@RequestMapping("/api/v2/productos")
@Tag(name = "Catálogo Público v2", description = "Endpoints versionados v2 para consulta pública del catálogo")
public class CatalogV2Controller {

    private final ProductUseCase productUseCase;

    public CatalogV2Controller(ProductUseCase productUseCase) {
        this.productUseCase = productUseCase;
    }

    @GetMapping
    @Operation(
            summary = "Listar catálogo público v2",
            description = "Lista productos con paginación, búsqueda textual (q) y filtro de categoría. Filtra estado ACTIVO por defecto."
    )
    @ApiResponse(responseCode = "200", description = "Página de productos")
    @ApiResponse(responseCode = "400", description = "Parámetro de paginación, categoría o estado inválido")
    public ResponseEntity<List<ProductResponseDTO>> listProducts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String estado
    ) {
        Category category = (categoria != null && !categoria.isBlank()) ? Category.fromString(categoria) : null;
        ProductStatus status = (estado != null && !estado.isBlank())
                ? ProductStatus.fromString(estado)
                : ProductStatus.ACTIVO;

        List<ProductResponseDTO> products = productUseCase
                .searchCatalogPaged(page, size, category, status, q)
                .stream()
                .map(ProductResponseDTO::fromDomain)
                .toList();

        return ResponseEntity.ok(products);
    }

    @GetMapping("/{codigo}")
    @Operation(
            summary = "Detalle de producto v2",
            description = "Obtiene ficha técnica y reseñas de un producto por su código SKU."
    )
    @ApiResponse(responseCode = "200", description = "Detalle del producto")
    @ApiResponse(responseCode = "400", description = "Formato de código SKU inválido")
    @ApiResponse(responseCode = "404", description = "Producto no encontrado")
    public ResponseEntity<ProductResponseDTO> getProduct(@PathVariable String codigo) {
        Product product = productUseCase.getProductByCode(ProductCode.of(codigo));
        return ResponseEntity.ok(ProductResponseDTO.fromDomain(product));
    }
}
