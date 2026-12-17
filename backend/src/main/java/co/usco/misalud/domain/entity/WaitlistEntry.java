package co.usco.misalud.domain.entity;

import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import co.usco.misalud.domain.enums.WaitlistStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(
    name = "waitlist_entries",
    indexes = {
        @Index(name = "idx_waitlist_patient_status", columnList = "patient_id, status"),
        @Index(name = "idx_waitlist_spec_status_created", columnList = "specialty, status, created_at")
    }
)
public class WaitlistEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    @Column(name = "waitlist_id")
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private User patient;

    @Enumerated(EnumType.STRING)
    @Column(name = "specialty", nullable = false, length = 30)
    private MedicalSpecialty specialty;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_modality", nullable = false, length = 20)
    @Builder.Default
    private AppointmentModality preferredModality = AppointmentModality.IN_PERSON;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_time_of_day", nullable = false, length = 20)
    @Builder.Default
    private PreferredTimeOfDay preferredTimeOfDay = PreferredTimeOfDay.ANY;

    @Column(name = "notes", length = 400)
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private WaitlistStatus status = WaitlistStatus.ACTIVE;

    @Column(name = "notified_appointment_id")
    private Long notifiedAppointmentId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "notified_at")
    private LocalDateTime notifiedAt;
}
