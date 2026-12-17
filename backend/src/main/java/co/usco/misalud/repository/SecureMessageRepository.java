package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.SecureMessage;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SecureMessageRepository extends JpaRepository<SecureMessage, Long> {

    @EntityGraph(attributePaths = {"sender"})
    List<SecureMessage> findByThreadIdOrderByCreatedAtAsc(Long threadId);

    long countByThreadId(Long threadId);
}
