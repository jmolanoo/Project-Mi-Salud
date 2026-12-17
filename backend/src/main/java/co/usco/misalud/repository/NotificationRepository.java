package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.Notification;
import co.usco.misalud.domain.enums.NotificationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findTop30ByRecipientIdOrderByCreatedAtDesc(Long recipientId);

    long countByRecipientIdAndReadFlagFalse(Long recipientId);

    List<Notification> findByRecipientIdAndReadFlagFalse(Long recipientId);

    boolean existsByRecipientIdAndTypeAndMessageContaining(Long recipientId, NotificationType type, String snippet);
}
