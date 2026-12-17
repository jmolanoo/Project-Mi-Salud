package co.usco.misalud.domain.entity;

import co.usco.misalud.domain.enums.MedicalSpecialty;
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
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@EqualsAndHashCode(onlyExplicitlyIncluded = true)
@Entity
@Table(
    name = "users",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_users_doc_type_number", columnNames = {"document_type", "document_number"}),
        @UniqueConstraint(name = "uk_users_doc_number", columnNames = {"document_number"})
    },
    indexes = {
        @Index(name = "idx_users_doc_number", columnList = "document_number")
    }
)
public class User {

    public static final String DEFAULT_PROFILE_PICTURE = "/profile-pictures/profile-picture-default.png";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @EqualsAndHashCode.Include
    @Column(name = "user_id")
    private Long id;

    @Column(name = "first_name", nullable = false, length = 100)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 100)
    private String lastName;

    @Column(name = "document_type", nullable = false, length = 30)
    private String documentType;

    @Column(name = "document_number", nullable = false, length = 50)
    private String documentNumber;

    @Column(name = "gender", nullable = false, length = 20)
    private String gender;

    @Column(name = "phone_number", nullable = false, length = 30)
    private String phoneNumber;

    @Column(name = "email", nullable = false, length = 150)
    private String email;

    @Column(name = "address", nullable = false, length = 200)
    private String address;

    @Column(name = "department", nullable = false, length = 100)
    private String department;

    @Column(name = "city", nullable = false, length = 100)
    private String city;

    @Column(name = "password", length = 255)
    private String password;

    @Column(name = "horary_start")
    private LocalTime horaryStart;

    @Column(name = "horary_end")
    private LocalTime horaryEnd;

    @Column(name = "user_active_status", nullable = false)
    private boolean userActive;

    @Column(name = "verification_code", length = 12)
    private String verificationCode;

    @Column(name = "verification_code_expires_at")
    private LocalDateTime verificationCodeExpiresAt;

    @Column(name = "verification_attempts")
    @Builder.Default
    private Integer verificationAttempts = 0;

    @Column(name = "last_verification_sent_at")
    private LocalDateTime lastVerificationSentAt;

    @Column(name = "profile_picture_path", nullable = false, length = 255)
    @Builder.Default
    private String profilePicturePath = DEFAULT_PROFILE_PICTURE;

    @Enumerated(EnumType.STRING)
    @Column(name = "medical_specialty", length = 30)
    private MedicalSpecialty medicalSpecialty;

    @Column(name = "birth_date")
    private LocalDate birthDate;

    @Column(name = "blood_type", length = 10)
    private String bloodType;

    @Column(name = "allergies", columnDefinition = "TEXT")
    private String allergies;

    @Column(name = "chronic_conditions", columnDefinition = "TEXT")
    private String chronicConditions;

    @Column(name = "emergency_contact_name", length = 120)
    private String emergencyContactName;

    @Column(name = "emergency_contact_phone", length = 30)
    private String emergencyContactPhone;

    @Column(name = "insurance_regime", length = 60)
    private String insuranceRegime;

    @Column(name = "medical_license_number", length = 60)
    private String medicalLicenseNumber;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
        name = "users_roles",
        joinColumns = @JoinColumn(name = "user_id"),
        inverseJoinColumns = @JoinColumn(name = "role_id")
    )
    @Builder.Default
    private Set<Role> roles = new HashSet<>();

    public String getFullName() {
        return firstName + " " + lastName;
    }
}
