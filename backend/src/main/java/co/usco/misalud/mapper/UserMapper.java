package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.Role;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.Period;

@Component
public class UserMapper {

    public RoleName extractPrimaryRole(User user) {
        if (user == null || user.getRoles() == null || user.getRoles().isEmpty()) {
            return RoleName.ROLE_PATIENT;
        }
        return user.getRoles().stream()
            .map(Role::getRoleName)
            .findFirst()
            .orElse(RoleName.ROLE_PATIENT);
    }

    public Integer computeAge(LocalDate birthDate) {
        if (birthDate == null) {
            return null;
        }
        return Period.between(birthDate, LocalDate.now()).getYears();
    }

    public UserSummaryDto toSummary(User user) {
        if (user == null) {
            return null;
        }
        return new UserSummaryDto(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getDocumentType(),
            user.getDocumentNumber(),
            user.getGender(),
            user.getPhoneNumber(),
            user.getEmail(),
            user.getProfilePicturePath(),
            user.getMedicalSpecialty(),
            user.getHoraryStart(),
            user.getHoraryEnd(),
            extractPrimaryRole(user),
            user.getBirthDate(),
            computeAge(user.getBirthDate()),
            user.getBloodType(),
            user.getAllergies(),
            user.getChronicConditions(),
            user.getInsuranceRegime(),
            user.getMedicalLicenseNumber(),
            user.isUserActive()
        );
    }

    public UserProfileDto toProfile(User user) {
        if (user == null) {
            return null;
        }
        return new UserProfileDto(
            user.getId(),
            user.getFirstName(),
            user.getLastName(),
            user.getDocumentType(),
            user.getDocumentNumber(),
            user.getGender(),
            user.getPhoneNumber(),
            user.getEmail(),
            user.getAddress(),
            user.getDepartment(),
            user.getCity(),
            user.getProfilePicturePath(),
            user.getMedicalSpecialty(),
            user.getHoraryStart(),
            user.getHoraryEnd(),
            extractPrimaryRole(user),
            user.getBirthDate(),
            computeAge(user.getBirthDate()),
            user.getBloodType(),
            user.getAllergies(),
            user.getChronicConditions(),
            user.getEmergencyContactName(),
            user.getEmergencyContactPhone(),
            user.getInsuranceRegime(),
            user.getMedicalLicenseNumber()
        );
    }
}
