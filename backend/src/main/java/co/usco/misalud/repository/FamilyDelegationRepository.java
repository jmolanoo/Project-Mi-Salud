package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.FamilyDelegation;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FamilyDelegationRepository extends JpaRepository<FamilyDelegation, Long> {

    @EntityGraph(attributePaths = {"grantor", "delegate"})
    List<FamilyDelegation> findByGrantorIdAndActiveTrueOrderByCreatedAtDesc(Long grantorId);

    @EntityGraph(attributePaths = {"grantor", "delegate"})
    List<FamilyDelegation> findByDelegateIdAndActiveTrueOrderByCreatedAtDesc(Long delegateId);

    boolean existsByGrantorIdAndDelegateIdAndActiveTrue(Long grantorId, Long delegateId);
}
