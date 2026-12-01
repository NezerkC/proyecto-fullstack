package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.Immutable;

/**
 * Read-only JPA mapping of Oracle table {@code VENTA}. Rows are written exclusively by
 * {@code PKG_SONIDO_VIVO}, hence {@link Immutable} and no setters.
 */
@Entity
@Immutable
@Table(name = "VENTA")
public class OracleSaleEntity {

    @Id
    @Column(name = "ID_VENTA", nullable = false)
    private Long id;

    @Column(name = "NRO_BOLETA", nullable = false, unique = true)
    private Long receiptNumber;

    @Column(name = "FECHA_VENTA", nullable = false)
    private LocalDateTime saleDate;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ID_CLIENTE", nullable = false)
    private OracleCustomerEntity customer;

    @Column(name = "SUBTOTAL", nullable = false)
    private Long subtotal;

    @Column(name = "DESCUENTO", nullable = false)
    private Long discount;

    @Column(name = "TOTAL", nullable = false)
    private Long total;

    @Column(name = "ESTADO_VENTA", length = 20, nullable = false)
    private String status;

    @OneToMany(mappedBy = "sale")
    @OrderBy("id")
    private List<OracleSaleLineEntity> lines = new ArrayList<>();

    protected OracleSaleEntity() {
    }

    public Long getId() {
        return id;
    }

    public Long getReceiptNumber() {
        return receiptNumber;
    }

    public LocalDateTime getSaleDate() {
        return saleDate;
    }

    public OracleCustomerEntity getCustomer() {
        return customer;
    }

    public Long getSubtotal() {
        return subtotal;
    }

    public Long getDiscount() {
        return discount;
    }

    public Long getTotal() {
        return total;
    }

    public String getStatus() {
        return status;
    }

    public List<OracleSaleLineEntity> getLines() {
        return lines;
    }
}
