package co.usco.misalud.domain.entity;

import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(name = "specialty_configs")
public class SpecialtyConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    @Column(name = "specialty_config_id")
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "code", nullable = false, unique = true, length = 30)
    private MedicalSpecialty code;

    @Column(name = "name_es", nullable = false, length = 100)
    private String nameEs;

    @Column(name = "name_en", nullable = false, length = 100)
    private String nameEn;

    @Column(name = "name_pt", nullable = false, length = 100)
    private String namePt;

    @Column(name = "requires_order", nullable = false)
    @Builder.Default
    private boolean requiresOrder = false;

    @Column(name = "slot_duration_minutes", nullable = false)
    @Builder.Default
    private Integer slotDurationMinutes = 20;

    @Column(name = "telemedicine_allowed", nullable = false)
    @Builder.Default
    private boolean telemedicineAllowed = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "default_place", nullable = false, length = 30)
    private AppointmentPlace defaultPlace;

    @Column(name = "active", nullable = false)
    @Builder.Default
    private boolean active = true;
}
