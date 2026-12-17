package co.usco.misalud.dto.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaveEncounterRequest {

    private Integer systolicBp;
    private Integer diastolicBp;
    private Integer heartRate;
    private Integer respiratoryRate;
    private Double temperature;
    private Integer oxygenSaturation;
    private Double weightKg;
    private Double heightCm;

    private String chiefComplaint;
    private String currentIllness;
    private String physicalExam;
    private String assessment;
    private String primaryDiagnosisCode;
    private String primaryDiagnosisName;
    private String secondaryDiagnoses;
    private String treatmentPlan;
    private String patientRecommendations;
}
