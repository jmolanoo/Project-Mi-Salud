package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.dto.request.SaveEncounterRequest;
import co.usco.misalud.dto.response.AppointmentSummaryDto;
import co.usco.misalud.dto.response.ClinicalEncounterDto;
import co.usco.misalud.dto.response.DocumentDto;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.AppointmentMapper;
import co.usco.misalud.mapper.ClinicalEncounterMapper;
import co.usco.misalud.mapper.DocumentMapper;
import co.usco.misalud.mapper.OrderMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ClinicalEncounterService {

    private static final DateTimeFormatter ADDENDUM_FORMAT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final ClinicalEncounterRepository encounterRepository;
    private final AppointmentRepository appointmentRepository;
    private final OrderRepository orderRepository;
    private final DocumentRepository documentRepository;
    private final ClinicalEncounterMapper encounterMapper;
    private final AppointmentMapper appointmentMapper;
    private final OrderMapper orderMapper;
    private final DocumentMapper documentMapper;

    @Transactional(readOnly = true)
    public AppointmentSummaryDto getDoctorWorkspaceSummary(Long doctorId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (!appointment.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        return buildSummary(appointment);
    }

    @Transactional(readOnly = true)
    public AppointmentSummaryDto getAppointmentSummaryForPatient(Long patientId, Long appointmentId) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (appointment.getPatient() == null || !appointment.getPatient().getId().equals(patientId)) {
            throw new BusinessRuleException("appointment.notOwnedByPatient", "Appointment does not belong to current patient");
        }
        if (appointment.getStatus() != AppointmentStatus.FINISHED) {
            throw new BusinessRuleException("appointment.notFinished", "Appointment summary is available only after completion");
        }
        return buildSummary(appointment);
    }

    @Transactional(readOnly = true)
    public List<ClinicalEncounterDto> getFinalizedEncountersForPatient(Long patientId) {
        return encounterRepository.findByPatientIdAndFinalizedTrueOrderByFinalizedAtDesc(patientId)
            .stream()
            .map(encounterMapper::toDto)
            .toList();
    }

    @Transactional
    public ClinicalEncounterDto saveDraft(Long doctorId, Long appointmentId, SaveEncounterRequest request) {
        Appointment appointment = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        if (!appointment.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        if (appointment.getPatient() == null) {
            throw new BusinessRuleException("appointment.noPatient", "Appointment has no patient assigned");
        }

        LocalDateTime now = LocalDateTime.now();
        ClinicalEncounter encounter = encounterRepository.findByAppointmentId(appointmentId)
            .orElseGet(() -> ClinicalEncounter.builder()
                .appointment(appointment)
                .patient(appointment.getPatient())
                .doctor(appointment.getDoctor())
                .createdAt(now)
                .finalized(false)
                .build());

        if (encounter.isFinalized()) {
            throw new BusinessRuleException("encounter.alreadyFinalized", "Finalized clinical encounters cannot be edited");
        }

        encounter.setSystolicBp(request.getSystolicBp());
        encounter.setDiastolicBp(request.getDiastolicBp());
        encounter.setHeartRate(request.getHeartRate());
        encounter.setRespiratoryRate(request.getRespiratoryRate());
        encounter.setTemperature(request.getTemperature());
        encounter.setOxygenSaturation(request.getOxygenSaturation());
        encounter.setWeightKg(request.getWeightKg());
        encounter.setHeightCm(request.getHeightCm());
        encounter.setChiefComplaint(trimOrNull(request.getChiefComplaint()));
        encounter.setCurrentIllness(trimOrNull(request.getCurrentIllness()));
        encounter.setPhysicalExam(trimOrNull(request.getPhysicalExam()));
        encounter.setAssessment(trimOrNull(request.getAssessment()));
        encounter.setPrimaryDiagnosisCode(trimOrNull(request.getPrimaryDiagnosisCode()));
        encounter.setPrimaryDiagnosisName(trimOrNull(request.getPrimaryDiagnosisName()));
        encounter.setSecondaryDiagnoses(trimOrNull(request.getSecondaryDiagnoses()));
        encounter.setTreatmentPlan(trimOrNull(request.getTreatmentPlan()));
        encounter.setPatientRecommendations(trimOrNull(request.getPatientRecommendations()));
        encounter.setUpdatedAt(now);

        return encounterMapper.toDto(encounterRepository.save(encounter));
    }

    @Transactional
    public void finalizeEncounterForAppointment(Long doctorId, Long appointmentId) {
        encounterRepository.findByAppointmentId(appointmentId).ifPresent(encounter -> {
            if (!encounter.getDoctor().getId().equals(doctorId)) {
                throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
            }
            if (!encounter.isFinalized()) {
                LocalDateTime now = LocalDateTime.now();
                encounter.setFinalized(true);
                encounter.setFinalizedAt(now);
                encounter.setUpdatedAt(now);
                encounterRepository.save(encounter);
            }
        });
    }

    @Transactional
    public ClinicalEncounterDto addAddendum(Long doctorId, Long appointmentId, String note) {
        ClinicalEncounter encounter = encounterRepository.findByAppointmentId(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("encounter.notFound", "Clinical encounter not found"));

        if (!encounter.getDoctor().getId().equals(doctorId)) {
            throw new BusinessRuleException("appointment.notAssignedToDoctor", "Appointment is not assigned to current doctor");
        }
        if (!encounter.isFinalized()) {
            throw new BusinessRuleException("encounter.notFinalized", "Addendums only apply to finalized encounters");
        }

        String header = "[" + LocalDateTime.now().format(ADDENDUM_FORMAT) + " - Dr. " + encounter.getDoctor().getFullName() + "] ";
        String entry = header + note.trim();
        String existing = encounter.getAddendumNotes();
        encounter.setAddendumNotes(existing == null || existing.isBlank() ? entry : existing + "\n\n" + entry);
        encounter.setUpdatedAt(LocalDateTime.now());
        return encounterMapper.toDto(encounterRepository.save(encounter));
    }

    private AppointmentSummaryDto buildSummary(Appointment appointment) {
        ClinicalEncounterDto encounterDto = encounterRepository.findByAppointmentId(appointment.getId())
            .map(encounterMapper::toDto)
            .orElse(null);

        List<OrderDto> orders = orderRepository
            .findBySourceAppointmentId(appointment.getId(), Sort.by(Sort.Direction.DESC, "createdAt"))
            .stream()
            .map(orderMapper::toDto)
            .toList();

        List<DocumentDto> documents = documentRepository
            .findByAppointmentId(appointment.getId(), Sort.by(Sort.Direction.DESC, "uploadDate"))
            .stream()
            .map(documentMapper::toDto)
            .toList();

        return new AppointmentSummaryDto(appointmentMapper.toDto(appointment), encounterDto, orders, documents);
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
