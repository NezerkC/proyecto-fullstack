package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

/**
 * Read-only JPA mapping of Oracle table {@code DETALLE_VENTA}.
 */
@Entity
@Immutable
@Table(name = "DETALLE_VENTA")
public class OracleSaleLineEntity {

    @Id
    @Column(name = "ID_DETALLE", nullable = false)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ID_VENTA", nullable = false)
    private OracleSaleEntity sale;

    @Column(name = "CODIGO_PRODUCTO", length = 50, nullable = false)
    private String productCode;

    @Column(name = "CANTIDAD", nullable = false)
    private Integer quantity;

    @Column(name = "PRECIO_UNITARIO", nullable = false)
    private Long unitPrice;

    @Column(name = "SUBTOTAL_LINEA", nullable = false)
    private Long lineTotal;

    protected OracleSaleLineEntity() {
    }

    public String getProductCode() {
        return productCode;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public Long getUnitPrice() {
        return unitPrice;
    }

    public Long getLineTotal() {
        return lineTotal;
    }
}
