package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("""
        SELECT a FROM AuditLog a
        WHERE (:action IS NULL OR :action = '' OR UPPER(a.action) LIKE UPPER(CONCAT('%', :action, '%')))
          AND (:resourceType IS NULL OR :resourceType = '' OR UPPER(a.resourceType) LIKE UPPER(CONCAT('%', :resourceType, '%')))
          AND (:userId IS NULL OR a.userId = :userId)
        ORDER BY a.timestamp DESC
    """)
    Page<AuditLog> searchLogs(
        @Param("action") String action,
        @Param("resourceType") String resourceType,
        @Param("userId") Long userId,
        Pageable pageable
    );
}
