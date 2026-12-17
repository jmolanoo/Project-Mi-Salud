package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.ScheduleBlockRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import co.usco.misalud.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class AppointmentSlotGeneratorService {

    private static final LocalTime LUNCH_START = LocalTime.of(12, 0);
    private static final LocalTime LUNCH_END = LocalTime.of(14, 0);
    private static final int DEFAULT_SLOT_MINUTES = 20;
    private static final int DAYS_AHEAD = 7;

    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final SpecialtyConfigRepository specialtyConfigRepository;
    private final ClinicLocationRepository clinicLocationRepository;
    private final ScheduleBlockRepository scheduleBlockRepository;

    @Scheduled(cron = "0 0 0 * * ?")
    @Transactional
    public void generateDailyAppointments() {
        generateForAllMedicalStaff();
    }

    @Transactional
    public void generateForAllMedicalStaff() {
        appointmentRepository.expirePastAvailableSlots(LocalDate.now(), LocalTime.now());
        List<User> medicalStaff = userRepository.findByRolesRoleName(RoleName.ROLE_MEDICAL_STAFF);
        for (User doctor : medicalStaff) {
            generateForDoctor(doctor);
        }
    }

    @Transactional
    public void generateForDoctor(User doctor) {
        if (doctor.getHoraryStart() == null || doctor.getHoraryEnd() == null || doctor.getMedicalSpecialty() == null) {
            return;
        }
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = startDate.plusDays(DAYS_AHEAD);
        SpecialtyConfig specialtyConfig = specialtyConfigRepository.findByCode(doctor.getMedicalSpecialty()).orElse(null);
        int slotMinutes = specialtyConfig != null && specialtyConfig.getSlotDurationMinutes() != null
            ? specialtyConfig.getSlotDurationMinutes()
            : DEFAULT_SLOT_MINUTES;
        AppointmentPlace place = specialtyConfig != null
            ? specialtyConfig.getDefaultPlace()
            : resolvePlace(doctor.getMedicalSpecialty());
        ClinicLocation defaultLocation = clinicLocationRepository.findFirstByPlaceTypeAndActiveTrueOrderByIdAsc(place)
            .orElse(null);
        List<ScheduleBlock> approvedBlocks = scheduleBlockRepository
            .findByDoctorIdAndStatusAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
                doctor.getId(),
                ScheduleBlockStatus.APPROVED,
                endDate.minusDays(1),
                startDate
            );

        List<Appointment> toCreate = new ArrayList<>();

        for (LocalDate date = startDate; date.isBefore(endDate); date = date.plusDays(1)) {
            if (date.getDayOfWeek() == DayOfWeek.SUNDAY) {
                continue;
            }
            Set<LocalTime> existingTimes = new HashSet<>(
                appointmentRepository.findExistingTimesByDoctorIdAndDate(doctor.getId(), date)
            );
            LocalTime current = doctor.getHoraryStart();
            while (current.isBefore(doctor.getHoraryEnd())) {
                LocalDate slotDate = date;
                LocalTime slotTime = current;
                boolean blocked = approvedBlocks.stream()
                    .anyMatch(block -> ScheduleBlockService.matchesBlock(block, slotDate, slotTime));
                if (!blocked
                    && (current.isBefore(LUNCH_START) || !current.isBefore(LUNCH_END))
                    && !existingTimes.contains(current)) {
                    toCreate.add(Appointment.builder()
                        .date(date)
                        .time(current)
                        .place(place)
                        .clinicLocation(defaultLocation)
                        .modality(AppointmentModality.IN_PERSON)
                        .status(AppointmentStatus.AVAILABLE)
                        .doctor(doctor)
                        .build());
                }
                current = current.plusMinutes(slotMinutes);
            }
        }

        if (!toCreate.isEmpty()) {
            appointmentRepository.saveAll(toCreate);
        }
    }

    private AppointmentPlace resolvePlace(MedicalSpecialty specialty) {
        return switch (specialty) {
            case LABORATORY -> AppointmentPlace.DIAGNOSTIC_CENTER;
            case DENTISTRY -> AppointmentPlace.DENTAL_CENTER;
            case GENERAL, SPECIALIST -> AppointmentPlace.CLINIC_CENTER;
        };
    }
}
