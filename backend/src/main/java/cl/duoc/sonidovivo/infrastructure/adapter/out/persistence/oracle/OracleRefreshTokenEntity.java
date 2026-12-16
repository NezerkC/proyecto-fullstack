package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * JPA entity mapping Oracle table {@code REFRESH_TOKEN} storing only SHA-256 refresh token hashes.
 */
@Entity
@Table(name = "REFRESH_TOKEN")
public class OracleRefreshTokenEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "seq_refresh_token_gen")
    @SequenceGenerator(name = "seq_refresh_token_gen", sequenceName = "SEQ_REFRESH_TOKEN", allocationSize = 1)
    @Column(name = "ID", nullable = false)
    private Long id;

    @Column(name = "USERNAME", length = 50, nullable = false)
    private String username;

    @Column(name = "TOKEN_HASH", length = 64, nullable = false, unique = true)
    private String tokenHash;

    @Column(name = "EXPIRA_EN", nullable = false)
    private LocalDateTime expiraEn;

    @Column(name = "REVOCADO", length = 1, nullable = false)
    private String revocado;

    @Column(name = "CREADO_EN", nullable = false)
    private LocalDateTime creadoEn;

    public OracleRefreshTokenEntity() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public void setTokenHash(String tokenHash) {
        this.tokenHash = tokenHash;
    }

    public LocalDateTime getExpiraEn() {
        return expiraEn;
    }

    public void setExpiraEn(LocalDateTime expiraEn) {
        this.expiraEn = expiraEn;
    }

    public String getRevocado() {
        return revocado;
    }

    public void setRevocado(String revocado) {
        this.revocado = revocado;
    }

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(LocalDateTime creadoEn) {
        this.creadoEn = creadoEn;
    }
}
