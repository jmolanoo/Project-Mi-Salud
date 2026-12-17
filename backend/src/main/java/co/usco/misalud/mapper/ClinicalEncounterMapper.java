package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.dto.response.ClinicalEncounterDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ClinicalEncounterMapper {

    private final UserMapper userMapper;

    public ClinicalEncounterDto toDto(ClinicalEncounter encounter) {
        if (encounter == null) {
            return null;
        }
        Appointment appt = encounter.getAppointment();
        return new ClinicalEncounterDto(
            encounter.getId(),
            appt != null ? appt.getId() : null,
            appt != null ? appt.getDate() : null,
            appt != null ? appt.getTime() : null,
            encounter.getDoctor() != null ? encounter.getDoctor().getMedicalSpecialty() : null,
            encounter.getSystolicBp(),
            encounter.getDiastolicBp(),
            encounter.getHeartRate(),
            encounter.getRespiratoryRate(),
            encounter.getTemperature(),
            encounter.getOxygenSaturation(),
            encounter.getWeightKg(),
            encounter.getHeightCm(),
            computeBmi(encounter.getWeightKg(), encounter.getHeightCm()),
            encounter.getChiefComplaint(),
            encounter.getCurrentIllness(),
            encounter.getPhysicalExam(),
            encounter.getAssessment(),
            encounter.getPrimaryDiagnosisCode(),
            encounter.getPrimaryDiagnosisName(),
            encounter.getSecondaryDiagnoses(),
            encounter.getTreatmentPlan(),
            encounter.getPatientRecommendations(),
            encounter.isFinalized(),
            encounter.getCreatedAt(),
            encounter.getUpdatedAt(),
            encounter.getFinalizedAt(),
            encounter.getAddendumNotes(),
            userMapper.toSummary(encounter.getDoctor()),
            userMapper.toSummary(encounter.getPatient())
        );
    }

    public static Double computeBmi(Double weightKg, Double heightCm) {
        if (weightKg == null || heightCm == null || weightKg <= 0 || heightCm <= 0) {
            return null;
        }
        double heightM = heightCm / 100.0;
        double bmi = weightKg / (heightM * heightM);
        return Math.round(bmi * 10.0) / 10.0;
    }
}
