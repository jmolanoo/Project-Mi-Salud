package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Role;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.AdminUpdateUserRequest;
import co.usco.misalud.dto.request.AssignRoleRequest;
import co.usco.misalud.dto.request.RegisterPatientRequest;
import co.usco.misalud.dto.request.RegisterStaffRequest;
import co.usco.misalud.dto.request.UpdateClinicalProfileRequest;
import co.usco.misalud.dto.request.UpdatePatientRequest;
import co.usco.misalud.dto.response.PatientClinicalSummaryDto;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ConflictException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.RoleRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final FileStorageService fileStorageService;
    private final AppointmentService appointmentService;
    private final OrderService orderService;
    private final DocumentService documentService;
    private final ClinicalEncounterService clinicalEncounterService;
    private final AppointmentSlotGeneratorService slotGeneratorService;

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(Long userId) {
        return userMapper.toProfile(findUserOrThrow(userId));
    }

    @Transactional
    public UserProfileDto updateProfilePicture(Long userId, MultipartFile file) {
        User user = findUserOrThrow(userId);
        String newPicturePath = fileStorageService.storeProfilePicture(file, user.getProfilePicturePath());
        user.setProfilePicturePath(newPicturePath);
        return userMapper.toProfile(userRepository.save(user));
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> getUsersByRole(RoleName roleName, String documentNumber) {
        List<User> users = (documentNumber == null || documentNumber.isBlank())
            ? userRepository.findByRolesRoleName(roleName)
            : userRepository.searchByRoleAndQuery(roleName, documentNumber.trim());
        return users.stream().map(userMapper::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public UserSummaryDto findByDocumentNumber(String documentNumber) {
        return userRepository.findByDocumentNumber(documentNumber.trim())
            .map(userMapper::toSummary)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "User not found"));
    }

    @Transactional(readOnly = true)
    public PatientClinicalSummaryDto getPatientClinicalSummary(Long patientId, int docsPage, int docsSize) {
        UserProfileDto patient = getProfile(patientId);
        return new PatientClinicalSummaryDto(
            patient,
            appointmentService.findByStatusAndPatient(AppointmentStatus.SCHEDULED, patientId),
            appointmentService.findByStatusAndPatient(AppointmentStatus.FINISHED, patientId),
            clinicalEncounterService.getFinalizedEncountersForPatient(patientId),
            orderService.findByPatientAndStatus(patientId, OrderStatus.PENDING),
            orderService.findByPatientAndStatus(patientId, OrderStatus.AUTHORIZED),
            orderService.findByPatientAndStatus(patientId, OrderStatus.REQUESTING),
            orderService.findByPatientAndStatus(patientId, OrderStatus.COMPLETED),
            documentService.getPatientDocuments(patientId, null, docsPage, docsSize)
        );
    }

    @Transactional
    public UserProfileDto updateClinicalProfile(Long patientId, UpdateClinicalProfileRequest request) {
        User patient = findUserOrThrow(patientId);
        patient.setBirthDate(request.getBirthDate());
        patient.setBloodType(trimOrNull(request.getBloodType()));
        patient.setAllergies(trimOrNull(request.getAllergies()));
        patient.setChronicConditions(trimOrNull(request.getChronicConditions()));
        patient.setEmergencyContactName(trimOrNull(request.getEmergencyContactName()));
        patient.setEmergencyContactPhone(trimOrNull(request.getEmergencyContactPhone()));
        patient.setInsuranceRegime(trimOrNull(request.getInsuranceRegime()));
        return userMapper.toProfile(userRepository.save(patient));
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String t = value.trim();
        return t.isEmpty() ? null : t;
    }

    @Transactional
    public UserProfileDto updatePatientContactInfo(Long patientId, UpdatePatientRequest request) {
        User patient = findUserOrThrow(patientId);
        patient.setEmail(request.getEmail().trim());
        patient.setPhoneNumber(request.getPhoneNumber().trim());
        patient.setAddress(request.getAddress().trim());
        patient.setDepartment(request.getDepartment().trim());
        patient.setCity(request.getCity().trim());
        return userMapper.toProfile(userRepository.save(patient));
    }

    @Transactional
    public UserProfileDto registerPatient(RegisterPatientRequest request) {
        String normalizedDocType = request.getDocumentType().trim().toLowerCase();
        String docNumber = request.getDocumentNumber().trim();
        assertDocumentUnique(normalizedDocType, docNumber);

        Role role = roleRepository.findByRoleName(RoleName.ROLE_PATIENT)
            .orElseThrow(() -> new ResourceNotFoundException("role.notFound", "Role not found"));

        boolean hasPassword = request.getPassword() != null && !request.getPassword().isBlank();
        User user = User.builder()
            .firstName(request.getFirstName().trim())
            .lastName(request.getLastName().trim())
            .documentType(normalizedDocType)
            .documentNumber(docNumber)
            .gender(request.getGender().trim())
            .phoneNumber(request.getPhoneNumber().trim())
            .email(request.getEmail().trim())
            .address(request.getAddress().trim())
            .department(request.getDepartment().trim())
            .city(request.getCity().trim())
            .password(hasPassword ? passwordEncoder.encode(request.getPassword()) : null)
            .userActive(hasPassword)
            .roles(new HashSet<>(Set.of(role)))
            .build();

        return userMapper.toProfile(userRepository.save(user));
    }

    @Transactional
    public UserProfileDto registerStaff(RegisterStaffRequest request) {
        String normalizedDocType = request.getDocumentType().trim().toLowerCase();
        String docNumber = request.getDocumentNumber().trim();
        assertDocumentUnique(normalizedDocType, docNumber);

        Role role = roleRepository.findByRoleName(request.getRole())
            .orElseThrow(() -> new ResourceNotFoundException("role.notFound", "Role not found"));

        User user = User.builder()
            .firstName(request.getFirstName().trim())
            .lastName(request.getLastName().trim())
            .documentType(normalizedDocType)
            .documentNumber(docNumber)
            .gender(request.getGender().trim())
            .phoneNumber(request.getPhoneNumber().trim())
            .email(request.getEmail().trim())
            .address(request.getAddress().trim())
            .department(request.getDepartment().trim())
            .city(request.getCity().trim())
            .password(passwordEncoder.encode(request.getPassword()))
            .userActive(true)
            .roles(new HashSet<>(Set.of(role)))
            .build();

        applyMedicalStaffFields(user, request.getRole(), request.getMedicalSpecialty(), request.getHoraryStart(), request.getHoraryEnd());

        User saved = userRepository.save(user);
        if (request.getRole() == RoleName.ROLE_MEDICAL_STAFF) {
            slotGeneratorService.generateForDoctor(saved);
        }
        return userMapper.toProfile(saved);
    }

    private void assertDocumentUnique(String normalizedDocType, String docNumber) {
        if (userRepository.existsByDocumentNumber(docNumber)
            || userRepository.existsByDocumentTypeIgnoreCaseAndDocumentNumber(normalizedDocType, docNumber)) {
            throw new ConflictException("user.documentAlreadyExists", "Document number already exists");
        }
    }

    @Transactional
    public UserSummaryDto assignRole(Long userId, AssignRoleRequest request) {
        User user = findUserOrThrow(userId);
        Role role = roleRepository.findByRoleName(request.getNewRole())
            .orElseThrow(() -> new ResourceNotFoundException("role.notFound", "Role not found"));

        user.setRoles(new HashSet<>(Set.of(role)));
        applyMedicalStaffFields(user, request.getNewRole(), request.getMedicalSpecialty(), request.getHoraryStart(), request.getHoraryEnd());

        User saved = userRepository.save(user);
        if (request.getNewRole() == RoleName.ROLE_MEDICAL_STAFF) {
            slotGeneratorService.generateForDoctor(saved);
        }
        return userMapper.toSummary(saved);
    }

    @Transactional
    public UserSummaryDto adminUpdateUser(Long userId, AdminUpdateUserRequest request) {
        User user = findUserOrThrow(userId);
        user.setFirstName(request.getFirstName().trim());
        user.setLastName(request.getLastName().trim());
        user.setPhoneNumber(request.getPhoneNumber().trim());
        user.setEmail(request.getEmail().trim());
        if (request.getAddress() != null && !request.getAddress().isBlank()) {
            user.setAddress(request.getAddress().trim());
        }
        if (request.getDepartment() != null && !request.getDepartment().isBlank()) {
            user.setDepartment(request.getDepartment().trim());
        }
        if (request.getCity() != null && !request.getCity().isBlank()) {
            user.setCity(request.getCity().trim());
        }
        if (request.getMedicalLicenseNumber() != null) {
            user.setMedicalLicenseNumber(trimOrNull(request.getMedicalLicenseNumber()));
        }
        if (request.getUserActive() != null) {
            user.setUserActive(request.getUserActive());
        }

        RoleName currentRole = userMapper.extractPrimaryRole(user);
        if (currentRole == RoleName.ROLE_MEDICAL_STAFF) {
            if (request.getMedicalSpecialty() != null) {
                user.setMedicalSpecialty(request.getMedicalSpecialty());
            }
            if (request.getHoraryStart() != null && !request.getHoraryStart().isBlank()) {
                user.setHoraryStart(parseTimeOrDefault(request.getHoraryStart(), LocalTime.of(6, 0)));
            }
            if (request.getHoraryEnd() != null && !request.getHoraryEnd().isBlank()) {
                user.setHoraryEnd(parseTimeOrDefault(request.getHoraryEnd(), LocalTime.of(18, 0)));
            }
        }

        User saved = userRepository.save(user);
        if (currentRole == RoleName.ROLE_MEDICAL_STAFF && saved.isUserActive()) {
            slotGeneratorService.generateForDoctor(saved);
        }
        return userMapper.toSummary(saved);
    }

    @Transactional
    public UserSummaryDto setUserActive(Long currentAdminId, Long targetUserId, boolean active) {
        if (!active && currentAdminId != null && currentAdminId.equals(targetUserId)) {
            throw new BusinessRuleException("admin.cannotDeactivateSelf", "You cannot deactivate your own account");
        }
        User user = findUserOrThrow(targetUserId);
        user.setUserActive(active);
        return userMapper.toSummary(userRepository.save(user));
    }

    private void applyMedicalStaffFields(
        User user,
        RoleName roleName,
        co.usco.misalud.domain.enums.MedicalSpecialty specialty,
        String horaryStart,
        String horaryEnd
    ) {
        if (roleName != RoleName.ROLE_MEDICAL_STAFF) {
            user.setMedicalSpecialty(null);
            user.setHoraryStart(null);
            user.setHoraryEnd(null);
            return;
        }
        if (specialty == null) {
            throw new BusinessRuleException("staff.specialtyRequired", "Medical specialty is required for medical staff");
        }
        user.setMedicalSpecialty(specialty);
        user.setHoraryStart(parseTimeOrDefault(horaryStart, LocalTime.of(6, 0)));
        user.setHoraryEnd(parseTimeOrDefault(horaryEnd, LocalTime.of(18, 0)));
    }

    private LocalTime parseTimeOrDefault(String value, LocalTime fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return LocalTime.parse(value.trim());
    }

    private User findUserOrThrow(Long userId) {
        return userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "User not found"));
    }
}
