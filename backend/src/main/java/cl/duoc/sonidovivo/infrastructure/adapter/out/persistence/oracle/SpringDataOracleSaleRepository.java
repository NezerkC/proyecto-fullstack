package cl.duoc.sonidovivo.infrastructure.adapter.out.persistence.oracle;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Spring Data JPA queries over {@link OracleSaleEntity}. Entity graphs fetch the associations in the
 * same query to avoid one extra select per receipt (N+1).
 */
public interface SpringDataOracleSaleRepository extends JpaRepository<OracleSaleEntity, Long> {

    @EntityGraph(attributePaths = "customer")
    @Query("""
            select s from OracleSaleEntity s
            where (:customerId is null or s.customer.id = :customerId)
              and (:status is null or s.status = :status)
            order by s.saleDate desc, s.id desc
            """)
    List<OracleSaleEntity> search(
            @Param("customerId") Long customerId,
            @Param("status") String status,
            Pageable pageable
    );

    @EntityGraph(attributePaths = {"customer", "lines"})
    Optional<OracleSaleEntity> findWithLinesById(Long id);
}
