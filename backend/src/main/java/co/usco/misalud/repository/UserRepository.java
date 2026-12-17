package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByDocumentNumberAndDocumentTypeIgnoreCase(String documentNumber, String documentType);

    boolean existsByDocumentTypeIgnoreCaseAndDocumentNumber(String documentType, String documentNumber);

    boolean existsByDocumentNumber(String documentNumber);

    Optional<User> findByDocumentNumber(String documentNumber);

    List<User> findByRolesRoleName(RoleName roleName);

    long countByRolesRoleName(RoleName roleName);

    List<User> findByRolesRoleNameAndDocumentNumberContainingIgnoreCase(RoleName roleName, String documentNumber);

    @Query("""
        SELECT DISTINCT u FROM User u
        JOIN u.roles r
        WHERE r.roleName = :roleName
          AND (
            LOWER(u.documentNumber) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(u.firstName) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(u.lastName) LIKE LOWER(CONCAT('%', :query, '%'))
            OR LOWER(CONCAT(u.firstName, ' ', u.lastName)) LIKE LOWER(CONCAT('%', :query, '%'))
          )
    """)
    List<User> searchByRoleAndQuery(@Param("roleName") RoleName roleName, @Param("query") String query);
}
