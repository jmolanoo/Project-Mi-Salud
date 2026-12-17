package co.usco.misalud.service;

import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.entity.WaitlistEntry;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import co.usco.misalud.domain.enums.WaitlistStatus;
import co.usco.misalud.dto.request.CreateWaitlistRequest;
import co.usco.misalud.dto.response.WaitlistEntryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.repository.WaitlistEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WaitlistService {

    private static final List<WaitlistStatus> OPEN_STATUSES = List.of(WaitlistStatus.ACTIVE, WaitlistStatus.NOTIFIED);

    private final WaitlistEntryRepository waitlistEntryRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final CatalogMapper catalogMapper;

    @Transactional(readOnly = true)
    public List<WaitlistEntryDto> getPatientWaitlist(Long patientId) {
        return waitlistEntryRepository.findByPatientIdOrderByCreatedAtDesc(patientId)
            .stream()
            .map(catalogMapper::toWaitlistDto)
            .toList();
    }

    @Transactional
    public WaitlistEntryDto joinWaitlist(Long patientId, CreateWaitlistRequest request) {
        User patient = userRepository.findById(patientId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "Patient not found"));

        if (waitlistEntryRepository.existsByPatientIdAndSpecialtyAndStatusIn(patientId, request.getSpecialty(), OPEN_STATUSES)) {
            throw new BusinessRuleException("waitlist.alreadyActive", "Patient already has an active waitlist entry for this specialty");
        }

        WaitlistEntry entry = WaitlistEntry.builder()
            .patient(patient)
            .specialty(request.getSpecialty())
            .preferredModality(request.getPreferredModality() != null ? request.getPreferredModality() : AppointmentModality.IN_PERSON)
            .preferredTimeOfDay(request.getPreferredTimeOfDay() != null ? request.getPreferredTimeOfDay() : PreferredTimeOfDay.ANY)
            .notes(request.getNotes() != null && !request.getNotes().isBlank() ? request.getNotes().trim() : null)
            .status(WaitlistStatus.ACTIVE)
            .createdAt(LocalDateTime.now())
            .build();

        return catalogMapper.toWaitlistDto(waitlistEntryRepository.save(entry));
    }

    @Transactional
    public void cancelWaitlist(Long patientId, Long waitlistId) {
        WaitlistEntry entry = waitlistEntryRepository.findById(waitlistId)
            .orElseThrow(() -> new ResourceNotFoundException("waitlist.notFound", "Waitlist entry not found"));

        if (!entry.getPatient().getId().equals(patientId)) {
            throw new BusinessRuleException("waitlist.notOwnedByPatient", "Waitlist entry does not belong to current patient");
        }
        entry.setStatus(WaitlistStatus.CANCELED);
        waitlistEntryRepository.save(entry);
    }

    @Transactional
    public void notifyNextWaitingPatient(MedicalSpecialty specialty, Long freedAppointmentId) {
        if (specialty == null) {
            return;
        }
        waitlistEntryRepository.findFirstBySpecialtyAndStatusOrderByCreatedAtAsc(specialty, WaitlistStatus.ACTIVE)
            .ifPresent(entry -> {
                entry.setStatus(WaitlistStatus.NOTIFIED);
                entry.setNotifiedAppointmentId(freedAppointmentId);
                entry.setNotifiedAt(LocalDateTime.now());
                waitlistEntryRepository.save(entry);
                notificationService.notify(
                    entry.getPatient(),
                    NotificationType.WAITLIST_AVAILABLE,
                    "Cupo disponible en lista de espera",
                    "Se liberó un horario en " + specialty.name() + ". Agenda ahora desde Agendamiento.",
                    "/patient/appointments/schedule"
                );
            });
    }

    @Transactional
    public void fulfillIfPresent(Long patientId, MedicalSpecialty specialty) {
        if (patientId == null || specialty == null) {
            return;
        }
        List<WaitlistEntry> openEntries = waitlistEntryRepository.findByPatientIdAndSpecialtyAndStatusIn(
            patientId, specialty, OPEN_STATUSES
        );
        if (!openEntries.isEmpty()) {
            openEntries.forEach(entry -> entry.setStatus(WaitlistStatus.FULFILLED));
            waitlistEntryRepository.saveAll(openEntries);
        }
    }
}
