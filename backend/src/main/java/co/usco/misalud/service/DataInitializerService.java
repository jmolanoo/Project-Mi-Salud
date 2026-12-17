package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.AuditLog;
import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Document;
import co.usco.misalud.domain.entity.FamilyDelegation;
import co.usco.misalud.domain.entity.MessageThread;
import co.usco.misalud.domain.entity.Notification;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.OrderItem;
import co.usco.misalud.domain.entity.Role;
import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.entity.SecureMessage;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.entity.WaitlistEntry;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.MessageCategory;
import co.usco.misalud.domain.enums.MessageThreadStatus;
import co.usco.misalud.domain.enums.NotificationType;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.domain.enums.Permission;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import co.usco.misalud.domain.enums.ResultClinicalStatus;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.domain.enums.ScheduleBlockType;
import co.usco.misalud.domain.enums.WaitlistStatus;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.AuditLogRepository;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.FamilyDelegationRepository;
import co.usco.misalud.repository.MessageThreadRepository;
import co.usco.misalud.repository.NotificationRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.repository.RoleRepository;
import co.usco.misalud.repository.ScheduleBlockRepository;
import co.usco.misalud.repository.SecureMessageRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.repository.WaitlistEntryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataInitializerService {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AppointmentRepository appointmentRepository;
    private final DocumentRepository documentRepository;
    private final OrderRepository orderRepository;
    private final ClinicalEncounterRepository clinicalEncounterRepository;
    private final ClinicLocationRepository clinicLocationRepository;
    private final SpecialtyConfigRepository specialtyConfigRepository;
    private final ScheduleBlockRepository scheduleBlockRepository;
    private final NotificationRepository notificationRepository;
    private final MessageThreadRepository messageThreadRepository;
    private final SecureMessageRepository secureMessageRepository;
    private final WaitlistEntryRepository waitlistEntryRepository;
    private final FamilyDelegationRepository familyDelegationRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppointmentSlotGeneratorService slotGeneratorService;

    @Transactional
    public void initializeData() {
        appointmentRepository.backfillNullVersions();
        seedCatalogConfigs();
        if (roleRepository.count() == 0) {
            seedInitialDatabase();
        }
        backfillClinicalSeedData();
        slotGeneratorService.generateForAllMedicalStaff();
    }

    private void seedCatalogConfigs() {
        if (clinicLocationRepository.count() == 0) {
            clinicLocationRepository.saveAll(List.of(
                ClinicLocation.builder()
                    .code("CLINIC_MAIN")
                    .name("Centro Clínico Principal")
                    .address("Calle 10 # 15-20")
                    .city("Neiva")
                    .phone("(608) 871-4000")
                    .placeType(AppointmentPlace.CLINIC_CENTER)
                    .active(true)
                    .build(),
                ClinicLocation.builder()
                    .code("CLINIC_NORTH")
                    .name("Sede Norte Mi Salud")
                    .address("Av. Circunvalar # 42-10")
                    .city("Neiva")
                    .phone("(608) 871-4020")
                    .placeType(AppointmentPlace.CLINIC_CENTER)
                    .active(true)
                    .build(),
                ClinicLocation.builder()
                    .code("DENTAL_MAIN")
                    .name("Centro Odontológico Especializado")
                    .address("Carrera 5 # 18-45")
                    .city("Neiva")
                    .phone("(608) 871-4050")
                    .placeType(AppointmentPlace.DENTAL_CENTER)
                    .active(true)
                    .build(),
                ClinicLocation.builder()
                    .code("DIAGNOSTIC_MAIN")
                    .name("Centro Diagnóstico y Laboratorio Central")
                    .address("Calle 21 # 8-30")
                    .city("Neiva")
                    .phone("(608) 871-4090")
                    .placeType(AppointmentPlace.DIAGNOSTIC_CENTER)
                    .active(true)
                    .build()
            ));
        }

        if (specialtyConfigRepository.count() == 0) {
            specialtyConfigRepository.saveAll(List.of(
                SpecialtyConfig.builder()
                    .code(MedicalSpecialty.GENERAL)
                    .nameEs("Medicina General")
                    .nameEn("General Medicine")
                    .namePt("Medicina Geral")
                    .requiresOrder(false)
                    .slotDurationMinutes(20)
                    .telemedicineAllowed(true)
                    .defaultPlace(AppointmentPlace.CLINIC_CENTER)
                    .active(true)
                    .build(),
                SpecialtyConfig.builder()
                    .code(MedicalSpecialty.DENTISTRY)
                    .nameEs("Odontología")
                    .nameEn("Dentistry")
                    .namePt("Odontologia")
                    .requiresOrder(false)
                    .slotDurationMinutes(20)
                    .telemedicineAllowed(false)
                    .defaultPlace(AppointmentPlace.DENTAL_CENTER)
                    .active(true)
                    .build(),
                SpecialtyConfig.builder()
                    .code(MedicalSpecialty.LABORATORY)
                    .nameEs("Laboratorio Clínico")
                    .nameEn("Clinical Laboratory")
                    .namePt("Laboratório Clínico")
                    .requiresOrder(true)
                    .slotDurationMinutes(20)
                    .telemedicineAllowed(false)
                    .defaultPlace(AppointmentPlace.DIAGNOSTIC_CENTER)
                    .active(true)
                    .build(),
                SpecialtyConfig.builder()
                    .code(MedicalSpecialty.SPECIALIST)
                    .nameEs("Medicina Especializada")
                    .nameEn("Specialist Medicine")
                    .namePt("Medicina Especializada")
                    .requiresOrder(true)
                    .slotDurationMinutes(20)
                    .telemedicineAllowed(true)
                    .defaultPlace(AppointmentPlace.CLINIC_CENTER)
                    .active(true)
                    .build()
            ));
        }
    }

    private void backfillClinicalSeedData() {
        userRepository.findByDocumentNumber("0000").ifPresent(patient -> {
            if (patient.getBirthDate() == null) {
                patient.setBirthDate(LocalDate.of(1996, 5, 14));
                patient.setBloodType("O+");
                patient.setAllergies("Penicilina, Dipirona");
                patient.setChronicConditions("Hipertensión arterial leve en control");
                patient.setEmergencyContactName("Laura Molano");
                patient.setEmergencyContactPhone("3105551234");
                patient.setInsuranceRegime("Contributivo");
                userRepository.save(patient);
            }

            List<Appointment> finished = appointmentRepository.findByStatusAndPatientId(
                AppointmentStatus.FINISHED,
                patient.getId(),
                Sort.by(Sort.Direction.DESC, "date")
            );
            for (Appointment appt : finished) {
                if (clinicalEncounterRepository.findByAppointmentId(appt.getId()).isEmpty()) {
                    LocalDateTime closedAt = LocalDateTime.of(appt.getDate(), appt.getTime().plusMinutes(20));
                    clinicalEncounterRepository.save(ClinicalEncounter.builder()
                        .appointment(appt)
                        .patient(patient)
                        .doctor(appt.getDoctor())
                        .systolicBp(124)
                        .diastolicBp(80)
                        .heartRate(74)
                        .respiratoryRate(16)
                        .temperature(36.6)
                        .oxygenSaturation(98)
                        .weightKg(74.5)
                        .heightCm(175.0)
                        .chiefComplaint("Control de rutina y revisión de cifras tensionales.")
                        .currentIllness("Paciente asintomático, refiere buena adherencia al manejo no farmacológico y ejercicio regular.")
                        .physicalExam("Paciente en buen estado general, ruidos cardíacos rítmicos sin soplos, campos pulmonares bien ventilados.")
                        .assessment("Control adecuado de hipertensión arterial esencial, sin signos de descompensación.")
                        .primaryDiagnosisCode("I10")
                        .primaryDiagnosisName("Hipertensión esencial (primaria)")
                        .treatmentPlan("Continuar dieta hiposódica, actividad física aeróbica 150 min/semana y control en 3 meses.")
                        .patientRecommendations("Tomar la presión arterial 2 veces por semana en reposo, evitar exceso de sal y asistir a toma de laboratorios de control.")
                        .finalized(true)
                        .createdAt(closedAt.minusMinutes(20))
                        .updatedAt(closedAt)
                        .finalizedAt(closedAt)
                        .build());
                }
            }
        });

        userRepository.findByRolesRoleName(RoleName.ROLE_MEDICAL_STAFF).forEach(doc -> {
            if (doc.getMedicalLicenseNumber() == null) {
                doc.setMedicalLicenseNumber("RM-" + doc.getDocumentNumber().substring(0, Math.min(6, doc.getDocumentNumber().length())));
                userRepository.save(doc);
            }
        });

        List<Appointment> unlinkedModality = appointmentRepository.findByModalityIsNull();
        if (!unlinkedModality.isEmpty()) {
            for (Appointment appt : unlinkedModality) {
                appt.setModality(AppointmentModality.IN_PERSON);
                if (appt.getClinicLocation() == null && appt.getPlace() != null) {
                    clinicLocationRepository.findFirstByPlaceTypeAndActiveTrueOrderByIdAsc(appt.getPlace())
                        .ifPresent(appt::setClinicLocation);
                }
            }
            appointmentRepository.saveAll(unlinkedModality);
        }

        if (scheduleBlockRepository.count() == 0) {
            userRepository.findByDocumentNumber("6789012345").ifPresent(dentist -> {
                LocalDate start = nextWorkday(LocalDate.now().plusDays(10));
                scheduleBlockRepository.save(ScheduleBlock.builder()
                    .doctor(dentist)
                    .startDate(start)
                    .endDate(start.plusDays(1))
                    .blockType(ScheduleBlockType.CONFERENCE)
                    .reason("Jornada de actualización en endodoncia y rehabilitación oral")
                    .status(ScheduleBlockStatus.PENDING)
                    .createdAt(LocalDateTime.now())
                    .build());
            });
        }
    }

    private void seedInitialDatabase() {
        log.info("Seeding enriched Mi Salud database...");

        Role rolePatient = Role.builder()
            .roleName(RoleName.ROLE_PATIENT)
            .permissions(new HashSet<>(Set.of(Permission.READ, Permission.UPDATE, Permission.CREATE)))
            .build();
        Role roleSupportStaff = Role.builder()
            .roleName(RoleName.ROLE_SUPPORT_STAFF)
            .permissions(new HashSet<>(Set.of(Permission.READ, Permission.UPDATE, Permission.CREATE, Permission.DELETE)))
            .build();
        Role roleMedicalStaff = Role.builder()
            .roleName(RoleName.ROLE_MEDICAL_STAFF)
            .permissions(new HashSet<>(Set.of(Permission.READ, Permission.UPDATE, Permission.CREATE, Permission.DELETE)))
            .build();
        Role roleAdmin = Role.builder()
            .roleName(RoleName.ROLE_ADMIN)
            .permissions(new HashSet<>(Set.of(Permission.READ, Permission.UPDATE, Permission.CREATE, Permission.DELETE)))
            .build();

        roleRepository.saveAll(List.of(rolePatient, roleSupportStaff, roleMedicalStaff, roleAdmin));

        String encodedDefaultPass = passwordEncoder.encode("1234");

        User user1 = User.builder()
            .firstName("Jairo").lastName("Molano")
            .documentType("cc").documentNumber("0000")
            .gender("Male").phoneNumber("3001234050").email("jairo.molano@example.com")
            .address("Calle 1 # 2-3").department("Huila").city("Neiva")
            .birthDate(LocalDate.of(1996, 5, 14))
            .bloodType("O+")
            .allergies("Penicilina, Dipirona")
            .chronicConditions("Hipertensión arterial leve en control")
            .emergencyContactName("Laura Molano")
            .emergencyContactPhone("3105551234")
            .insuranceRegime("Contributivo")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(rolePatient))).build();

        User user2 = User.builder()
            .firstName("Carlos").lastName("Perez")
            .documentType("cc").documentNumber("1234567890")
            .gender("Male").phoneNumber("3001234567").email("carlos.perez@example.com")
            .address("Carrera 10 # 20-30").department("Antioquia").city("Medellin")
            .birthDate(LocalDate.of(1984, 9, 22))
            .bloodType("A+")
            .allergies("Sulfonamidas")
            .chronicConditions("Diabetes mellitus tipo 2 en manejo oral")
            .emergencyContactName("Marta Perez")
            .emergencyContactPhone("3014448899")
            .insuranceRegime("Contributivo")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(rolePatient))).build();

        User user3 = User.builder()
            .firstName("Ana").lastName("Gomez")
            .documentType("cc").documentNumber("2345678901")
            .gender("Female").phoneNumber("3102345678").email("ana.gomez@example.com")
            .address("Calle 50 # 60-70").department("Cundinamarca").city("Bogota")
            .birthDate(LocalDate.of(1991, 3, 8))
            .bloodType("B+")
            .chronicConditions("Asma bronquial leve intermitente")
            .emergencyContactName("Jairo Molano")
            .emergencyContactPhone("3001234050")
            .insuranceRegime("Subsidiado")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(rolePatient))).build();

        User inactivePatient = User.builder()
            .firstName("Sofia").lastName("Torres")
            .documentType("cc").documentNumber("1111111111")
            .gender("Female").phoneNumber("3159876543").email("sofia.torres@example.com")
            .address("Calle 25 # 14-18").department("Huila").city("Neiva")
            .birthDate(LocalDate.of(1999, 11, 30))
            .bloodType("O-")
            .insuranceRegime("Subsidiado")
            .password(null).userActive(false)
            .roles(new HashSet<>(Set.of(rolePatient))).build();

        User admin = User.builder()
            .firstName("Luis").lastName("Martinez")
            .documentType("cc").documentNumber("3456789012")
            .gender("Male").phoneNumber("3203456789").email("luis.martinez@example.com")
            .address("Avenida 30 # 40-50").department("Valle del Cauca").city("Cali")
            .birthDate(LocalDate.of(1982, 4, 17))
            .bloodType("A-")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleAdmin))).build();

        User support = User.builder()
            .firstName("Maria").lastName("Lopez")
            .documentType("cc").documentNumber("4567890123")
            .gender("Female").phoneNumber("3304567890").email("maria.lopez@example.com")
            .address("Calle 70 # 80-90").department("Santander").city("Bucaramanga")
            .birthDate(LocalDate.of(1989, 7, 11))
            .bloodType("O+")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleSupportStaff))).build();

        User doctorGeneral = User.builder()
            .firstName("Jorge").lastName("Ramirez")
            .documentType("cc").documentNumber("5678901234")
            .gender("Male").phoneNumber("3405678901").email("jorge.ramirez@example.com")
            .address("Carrera 20 # 30-40").department("Atlantico").city("Barranquilla")
            .birthDate(LocalDate.of(1979, 2, 19))
            .bloodType("O+")
            .medicalLicenseNumber("RM-567890")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleMedicalStaff)))
            .medicalSpecialty(MedicalSpecialty.GENERAL)
            .horaryStart(LocalTime.of(6, 0)).horaryEnd(LocalTime.of(18, 0)).build();

        User doctorDentistry = User.builder()
            .firstName("Laura").lastName("Fernandez")
            .documentType("ti").documentNumber("6789012345")
            .gender("Female").phoneNumber("3506789012").email("laura.fernandez@example.com")
            .address("Avenida 40 # 50-60").department("Bolivar").city("Cartagena")
            .birthDate(LocalDate.of(1986, 10, 4))
            .bloodType("A+")
            .medicalLicenseNumber("RM-678901")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleMedicalStaff)))
            .medicalSpecialty(MedicalSpecialty.DENTISTRY)
            .horaryStart(LocalTime.of(6, 0)).horaryEnd(LocalTime.of(18, 0)).build();

        User doctorLab = User.builder()
            .firstName("Pedro").lastName("Gonzalez")
            .documentType("cc").documentNumber("7890123456")
            .gender("Male").phoneNumber("3607890123").email("pedro.gonzalez@example.com")
            .address("Calle 80 # 90-100").department("Boyaca").city("Tunja")
            .birthDate(LocalDate.of(1981, 6, 25))
            .bloodType("B-")
            .medicalLicenseNumber("RM-789012")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleMedicalStaff)))
            .medicalSpecialty(MedicalSpecialty.LABORATORY)
            .horaryStart(LocalTime.of(6, 0)).horaryEnd(LocalTime.of(18, 0)).build();

        User doctorSpecialist = User.builder()
            .firstName("Lucia").lastName("Martinez")
            .documentType("cc").documentNumber("8901234567")
            .gender("Female").phoneNumber("3708901234").email("lucia.martinez@example.com")
            .address("Carrera 50 # 60-70").department("Caldas").city("Manizales")
            .birthDate(LocalDate.of(1977, 12, 1))
            .bloodType("AB+")
            .medicalLicenseNumber("RM-890123")
            .password(encodedDefaultPass).userActive(true)
            .roles(new HashSet<>(Set.of(roleMedicalStaff)))
            .medicalSpecialty(MedicalSpecialty.SPECIALIST)
            .horaryStart(LocalTime.of(6, 0)).horaryEnd(LocalTime.of(18, 0)).build();

        userRepository.saveAll(List.of(
            user1, user2, user3, inactivePatient, admin, support,
            doctorGeneral, doctorDentistry, doctorLab, doctorSpecialist
        ));

        ClinicLocation clinicMain = clinicLocationRepository.findByCode("CLINIC_MAIN").orElseThrow();
        ClinicLocation clinicNorth = clinicLocationRepository.findByCode("CLINIC_NORTH").orElseThrow();
        ClinicLocation dentalMain = clinicLocationRepository.findByCode("DENTAL_MAIN").orElseThrow();
        ClinicLocation diagnosticMain = clinicLocationRepository.findByCode("DIAGNOSTIC_MAIN").orElseThrow();

        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        LocalDate dPast35 = pastWorkday(today.minusDays(35));
        LocalDate dPast21 = pastWorkday(today.minusDays(21));
        LocalDate dPast10 = pastWorkday(today.minusDays(10));
        LocalDate dPast7 = pastWorkday(today.minusDays(7));
        LocalDate dPast5 = pastWorkday(today.minusDays(5));
        LocalDate dPast3 = pastWorkday(today.minusDays(3));
        LocalDate dToday = nextWorkday(today);
        LocalDate dNext1 = nextWorkday(dToday.plusDays(1));
        LocalDate dNext3 = nextWorkday(dToday.plusDays(3));

        // 1. Historical FINISHED appointments (with full clinical encounters)
        Appointment apptHist1 = appointmentRepository.save(Appointment.builder()
            .date(dPast35).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
            .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.FINISHED)
            .checkedInAt(LocalDateTime.of(dPast35, LocalTime.of(8, 48)))
            .startedAt(LocalDateTime.of(dPast35, LocalTime.of(9, 2)))
            .doctor(doctorGeneral).patient(user1).build());

        Appointment apptHist2 = appointmentRepository.save(Appointment.builder()
            .date(dPast21).time(LocalTime.of(10, 20))
            .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
            .modality(AppointmentModality.TELEMEDICINE).status(AppointmentStatus.FINISHED)
            .checkedInAt(LocalDateTime.of(dPast21, LocalTime.of(10, 14)))
            .startedAt(LocalDateTime.of(dPast21, LocalTime.of(10, 21)))
            .doctor(doctorSpecialist).patient(user1).build());

        Appointment apptHist3 = appointmentRepository.save(Appointment.builder()
            .date(dPast10).time(LocalTime.of(14, 20))
            .place(AppointmentPlace.DENTAL_CENTER).clinicLocation(dentalMain)
            .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.FINISHED)
            .checkedInAt(LocalDateTime.of(dPast10, LocalTime.of(14, 10)))
            .startedAt(LocalDateTime.of(dPast10, LocalTime.of(14, 22)))
            .doctor(doctorDentistry).patient(user1).build());

        Appointment apptHist4 = appointmentRepository.save(Appointment.builder()
            .date(dPast10).time(LocalTime.of(11, 0))
            .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicNorth)
            .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.FINISHED)
            .checkedInAt(LocalDateTime.of(dPast10, LocalTime.of(10, 50)))
            .startedAt(LocalDateTime.of(dPast10, LocalTime.of(11, 0)))
            .doctor(doctorGeneral).patient(user2).build());

        Appointment apptHist5 = appointmentRepository.save(Appointment.builder()
            .date(dPast7).time(LocalTime.of(16, 0))
            .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
            .modality(AppointmentModality.TELEMEDICINE).status(AppointmentStatus.FINISHED)
            .checkedInAt(LocalDateTime.of(dPast7, LocalTime.of(15, 52)))
            .startedAt(LocalDateTime.of(dPast7, LocalTime.of(16, 1)))
            .doctor(doctorGeneral).patient(user3).build());

        // Canceled & No-show historical appointments
        appointmentRepository.saveAll(List.of(
            Appointment.builder()
                .date(dPast5).time(LocalTime.of(7, 40))
                .place(AppointmentPlace.DIAGNOSTIC_CENTER).clinicLocation(diagnosticMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.CANCELED)
                .doctor(doctorLab).patient(user1).build(),
            Appointment.builder()
                .date(dPast3).time(LocalTime.of(15, 0))
                .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.NO_SHOW)
                .doctor(doctorGeneral).patient(user2).build()
        ));

        // 2. Active orders (linked to source encounters, with structured OrderItems)
        Order ordMedAuth = createOrder(
            OrderType.MEDICATION, OrderStatus.AUTHORIZED, user1, doctorGeneral, support, apptHist1,
            now.minusDays(5), now.minusDays(4), now.plusDays(30), null, null, null,
            "Continuidad de manejo antihipertensivo y control metabólico integral.",
            List.of(
                item("Losartán Potásico", "ATC-C09CA01", "50 mg", "Oral", "Cada 12 horas", "30 días", 60, "Tomar preferiblemente a la misma hora con agua."),
                item("Atorvastatina", "ATC-C10AA05", "20 mg", "Oral", "1 vez al día (noche)", "30 días", 30, "Administrar después de la cena.")
            )
        );

        Order ordMedDelivery = createOrder(
            OrderType.MEDICATION, OrderStatus.IN_DELIVERY, user1, doctorSpecialist, support, apptHist2,
            now.minusDays(3), now.minusDays(2), now.plusDays(25), null, null,
            "Despachado por farmacia domiciliaria — entrega programada hoy entre 2:00 PM y 5:00 PM.",
            "Terapia de prevención cardiovascular secundaria y protección endotelial.",
            List.of(
                item("Ácido Acetilsalicílico", "ATC-B01AC06", "100 mg", "Oral", "1 vez al día", "30 días", 30, "Tomar después del almuerzo."),
                item("Ácidos Grasos Omega-3", "ATC-C10AX06", "1000 mg", "Oral", "1 cápsula diaria", "30 días", 30, "Acompañar con alimento.")
            )
        );

        Order ordMedDone = createOrder(
            OrderType.MEDICATION, OrderStatus.COMPLETED, user1, doctorDentistry, support, apptHist3,
            now.minusDays(10), now.minusDays(9), now.plusDays(15), null, now.minusDays(8),
            "Entregado en sede principal a Jairo Molano (CC 0000).",
            "Tratamiento antiséptico y analgésico posterior a profilaxis periodontal.",
            List.of(
                item("Clorhexidina Enjuague 0.12%", "ATC-A01AB03", "15 ml", "Tópica bucal", "Cada 12 horas", "7 días", 1, "Realizar enjuague durante 30 segundos sin ingerir."),
                item("Acetaminofén", "ATC-N02BE01", "500 mg", "Oral", "Cada 8 horas si hay dolor", "5 días", 15, "Evitar superar 3 g al día.")
            )
        );

        Order ordLabAuth = createOrder(
            OrderType.LAB_APPOINTMENT, OrderStatus.AUTHORIZED, user1, doctorGeneral, support, apptHist1,
            now.minusDays(4), now.minusDays(3), now.plusDays(45), null, null, null,
            "Panel de laboratorio de control cardiovascular y función renal en ayunas.",
            List.of(
                item("Hemograma Tipo IV automatizado", "CUPS-902210", "Muestra venosa", "Laboratorio", "Única toma", "1 sesión", 1, "Ayuno de 8 horas."),
                item("Perfil Lipídico Completo", "CUPS-903868", "Suero", "Laboratorio", "Única toma", "1 sesión", 1, "Ayuno estricto de 10-12 horas."),
                item("Creatinina Sérica + Tasa de Filtración", "CUPS-903895", "Suero", "Laboratorio", "Única toma", "1 sesión", 1, "Mantener hidratación normal.")
            )
        );

        Order ordSpecAuth = createOrder(
            OrderType.SPECIALIST_APPOINTMENT, OrderStatus.AUTHORIZED, user1, doctorGeneral, support, apptHist1,
            now.minusDays(6), now.minusDays(5), now.plusDays(60), null, null, null,
            "Valoración de seguimiento por Medicina Interna / Cardiología preventiva.",
            List.of(
                item("Consulta de control por Medicina Especializada", "CUPS-890302", "20 min", "Telemedicina", "Cita única", "1 sesión", 1, "Tener a mano registro de presión arterial domiciliaria.")
            )
        );

        // Pending / Requesting orders for Support SLA queue (>= 2 days overdue)
        createOrder(
            OrderType.SPECIALIST_APPOINTMENT, OrderStatus.REQUESTING, user1, doctorGeneral, null, apptHist1,
            now.minusDays(3), null, null, null, null, null,
            "Interconsulta con Nefrología preventiva para evaluación de microalbuminuria.",
            List.of(
                item("Consulta primera vez por Nefrología", "CUPS-890273", "30 min", "Presencial", "Cita única", "1 sesión", 1, "Presentar resultados de creatinina reciente.")
            )
        );

        createOrder(
            OrderType.LAB_APPOINTMENT, OrderStatus.PENDING, user1, doctorSpecialist, null, apptHist2,
            now.minusDays(3), null, null, null, null, null,
            "Monitoreo ambulatorio de perfil tiroideo y electrolitos séricos.",
            List.of(
                item("TSH Ultrasensible", "CUPS-904902", "Suero", "Laboratorio", "Única toma", "1 sesión", 1, "Ayuno de 8 horas."),
                item("Ionograma (Na, K, Cl)", "CUPS-903835", "Suero", "Laboratorio", "Única toma", "1 sesión", 1, "Sin preparación adicional.")
            )
        );

        createOrder(
            OrderType.SPECIALIST_APPOINTMENT, OrderStatus.REJECTED, user1, doctorGeneral, support, apptHist1,
            now.minusDays(14), now.minusDays(13), null,
            "La solicitud requiere adjuntar resultado previo de electrocardiograma vigente antes de autorizar cardiología invasiva.",
            null, null,
            "Solicitud de prueba de esfuerzo / valoración subespecializada.",
            List.of(
                item("Prueba de esfuerzo cardiovascular", "CUPS-894102", "40 min", "Presencial", "Única vez", "1 sesión", 1, "Requiere electrocardiograma basal previo.")
            )
        );

        createOrder(
            OrderType.MEDICATION, OrderStatus.PENDING, user2, doctorGeneral, null, apptHist4,
            now.minusDays(4), null, null, null, null, null,
            "Ajuste de terapia antidiabética oral e insumos de automonitoreo glucémico.",
            List.of(
                item("Metformina Clorhidrato", "ATC-A10BA02", "850 mg", "Oral", "Cada 12 horas", "30 días", 60, "Tomar inmediatamente después de las comidas."),
                item("Tirillas reactivas para glucómetro", "INS-GLU-50", "Caja x 50", "Capilar", "2 mediciones/día", "25 días", 1, "Registrar valores en ayunas y posprandial.")
            )
        );

        createOrder(
            OrderType.MEDICATION, OrderStatus.AUTHORIZED, user3, doctorGeneral, support, apptHist5,
            now.minusDays(2), now.minusDays(1), now.plusDays(30), null, null, null,
            "Control de vía aérea y manejo de rescate para asma bronquial leve.",
            List.of(
                item("Budesonida Inhalador", "ATC-R03BA02", "200 mcg", "Inhalatoria", "1 inhalación cada 12 horas", "30 días", 1, "Enjuagar la boca después de cada aplicación."),
                item("Salbutamol Inhalador", "ATC-R03AC02", "100 mcg", "Inhalatoria", "2 puff en caso de disnea", "30 días", 1, "Uso exclusivo de rescate.")
            )
        );

        // 3. Today's active appointments (populates Reception, Doctor Day Appointments, Next Patient)
        Appointment apptTodayInProgress = appointmentRepository.save(Appointment.builder()
            .date(dToday).time(LocalTime.of(9, 20))
            .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
            .modality(AppointmentModality.TELEMEDICINE).status(AppointmentStatus.IN_PROGRESS)
            .checkedInAt(now.minusMinutes(25))
            .startedAt(now.minusMinutes(8))
            .doctor(doctorGeneral).patient(user3).build());

        appointmentRepository.saveAll(List.of(
            Appointment.builder()
                .date(dToday).time(LocalTime.of(8, 40))
                .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.CHECKED_IN)
                .checkedInAt(now.minusMinutes(12))
                .doctor(doctorGeneral).patient(user2).build(),
            Appointment.builder()
                .date(dToday).time(LocalTime.of(15, 20))
                .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.SCHEDULED)
                .doctor(doctorGeneral).patient(user1).build(),
            Appointment.builder()
                .date(dToday).time(LocalTime.of(10, 0))
                .place(AppointmentPlace.DENTAL_CENTER).clinicLocation(dentalMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.CHECKED_IN)
                .checkedInAt(now.minusMinutes(18))
                .doctor(doctorDentistry).patient(user2).build(),
            Appointment.builder()
                .date(dToday).time(LocalTime.of(14, 40))
                .place(AppointmentPlace.DIAGNOSTIC_CENTER).clinicLocation(diagnosticMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.SCHEDULED)
                .doctor(doctorLab).patient(user3).build(),
            Appointment.builder()
                .date(dToday).time(LocalTime.of(16, 0))
                .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicNorth)
                .modality(AppointmentModality.TELEMEDICINE).status(AppointmentStatus.SCHEDULED)
                .doctor(doctorSpecialist).patient(user2).build(),
            // Future scheduled appointments for Jairo Molano (user1)
            Appointment.builder()
                .date(dNext1).time(LocalTime.of(9, 0))
                .place(AppointmentPlace.DENTAL_CENTER).clinicLocation(dentalMain)
                .modality(AppointmentModality.IN_PERSON).status(AppointmentStatus.SCHEDULED)
                .doctor(doctorDentistry).patient(user1).build(),
            Appointment.builder()
                .date(dNext3).time(LocalTime.of(10, 40))
                .place(AppointmentPlace.CLINIC_CENTER).clinicLocation(clinicMain)
                .modality(AppointmentModality.TELEMEDICINE).status(AppointmentStatus.SCHEDULED)
                .order(ordSpecAuth)
                .doctor(doctorSpecialist).patient(user1).build()
        ));

        // 4. Clinical Encounters (5 finalized + 1 in-progress draft)
        clinicalEncounterRepository.saveAll(List.of(
            buildEncounter(apptHist1, 128, 82, 76, 16, 36.5, 98, 75.2, 175.0,
                "Control cardiovascular semestral y revisión de cifras tensionales.",
                "Paciente refiere episodios aislados de cefalea occipital leve asociados a estrés laboral, sin dolor torácico ni disnea.",
                "Buen estado general, normohidratado, ruidos cardíacos rítmicos sin soplos, campos pulmonares claros, sin edema en miembros inferiores.",
                "Hipertensión arterial esencial estadio 1 bien controlada con esquema actual.",
                "I10", "Hipertensión esencial (primaria)", "Z72.4 - Dieta y hábitos alimentarios inapropiados",
                "Continuar Losartán 50 mg c/12h, iniciar Atorvastatina 20 mg noche, solicitar perfil lipídico y creatinina.",
                "Reducir ingesta de sodio (< 2g/día), caminar 30 minutos diarios y llevar bitácora semanal de tensión arterial.",
                null, true),
            buildEncounter(apptHist2, 122, 78, 72, 16, 36.6, 99, 74.6, 175.0,
                "Teleconsulta de seguimiento por Medicina Especializada y revisión de perfil lipídico.",
                "Paciente asintomático desde el ajuste de estatinas; refiere tolerancia adecuada a la medicación.",
                "Evaluación por video en buen estado general, sin dificultad respiratoria, cifras tensionales domiciliarias reportadas en 120/78 mmHg.",
                "Dislipidemia mixta en respuesta favorable al tratamiento hipolipemiante.",
                "E78.0", "Hipercolesterolemia pura", "I10 - Hipertensión esencial (primaria)",
                "Continuar manejo con estatinas y cardioprotección; control analítico en 8 semanas.",
                "Mantener alimentación rica en fibra y omega-3; evitar grasas saturadas y azúcares refinados.",
                "Adenda clínica: se revisa reporte de perfil lipídico posterior a consulta confirmando descenso de LDL a 98 mg/dL.", true),
            buildEncounter(apptHist3, 120, 76, 70, 15, 36.4, 98, 74.4, 175.0,
                "Valoración odontológica preventiva y profilaxis semestral.",
                "Sensibilidad gingival leve al cepillado en sector molar inferior derecho.",
                "Mucosa oral húmeda, inflamación gingival localizada leve en zona 46-47, sin abscesos ni movilidad dental.",
                "Gingivitis crónica localizada asociada a placa bacteriana.",
                "K05.1", "Gingivitis crónica", null,
                "Detartraje supragingival completo, profilaxis y enjuague con clorhexidina 0.12% por 7 días.",
                "Cepillado dental con técnica de Bass modificada 3 veces al día y uso diario de seda dental.",
                null, true),
            buildEncounter(apptHist4, 134, 84, 80, 17, 36.7, 97, 84.0, 172.0,
                "Control de diabetes mellitus tipo 2 y entrega de glucometrías.",
                "Refiere poliuria nocturna ocasional tras cenas tardías; sin hipoglucemias.",
                "Sobrepeso leve, pies sin lesiones ni úlceras, sensibilidad conservada al monofilamento.",
                "Diabetes mellitus tipo 2 con metas glucémicas parcialmente cumplidas.",
                "E11.9", "Diabetes mellitus tipo 2 sin mención de complicación", "E66.9 - Obesidad no especificada",
                "Continuar Metformina 850 mg cada 12h y reforzar plan nutricional.",
                "Evitar bebidas azucaradas, fraccionar comidas en 5 porciones pequeñas y acudir a control en 1 mes.",
                null, true),
            buildEncounter(apptHist5, 114, 72, 78, 18, 36.5, 97, 61.5, 164.0,
                "Teleconsulta por tos seca nocturna intermitente.",
                "Cuadro de 5 días de tos seca desencadenada por cambios de temperatura, sin fiebre.",
                "Teleorientación: habla en frases completas, sin tiraje intercostal observable ni cianosis.",
                "Asma bronquial leve controlada con componente alérgico estacional.",
                "J45.9", "Asma, no especificada", null,
                "Budesonida inhalador 200 mcg cada 12h + Salbutamol de rescate.",
                "Evitar exposición a polvo y humo; usar inhalocámara y acudir a urgencias ante dificultad respiratoria.",
                null, true),
            buildEncounter(apptTodayInProgress, 116, 74, 82, 18, 36.6, 98, 61.2, 164.0,
                "Control de seguimiento tras inicio de inhalador de mantenimiento.",
                "Paciente reporta mejoría marcada de la tos nocturna en las últimas 48 horas.",
                "En curso: buena mecánica ventilatoria durante la entrevista.",
                null, null, null, null, null, null, null, false)
        ));

        // 5. Clinical Documents (linked to historical appointments & reviewed statuses)
        documentRepository.saveAll(List.of(
            Document.builder()
                .name("PERFIL LIPIDICO Y FUNCION RENAL")
                .type(DocumentType.LABORATORY_RESULT)
                .path("1732168096134-RESULTADO DE LABORATORIO.pdf")
                .patient(user1).uploadBy(doctorLab).appointment(apptHist1)
                .clinicalStatus(ResultClinicalStatus.ABNORMAL)
                .clinicalNotes("Colesterol total 218 mg/dL, LDL 132 mg/dL, Creatinina 0.94 mg/dL.")
                .doctorComment("Colesterol LDL discretamente elevado; se ajusta estatina nocturna y se repite control en 8 semanas.")
                .readByPatientAt(now.minusDays(18))
                .build(),
            Document.builder()
                .name("VALORACION CARDIOLOGIA PREVENTIVA")
                .type(DocumentType.OTHER)
                .path("1732168088035-RESULTADO DE ESPECIALISTA.pdf")
                .patient(user1).uploadBy(doctorSpecialist).appointment(apptHist2)
                .clinicalStatus(ResultClinicalStatus.NORMAL)
                .clinicalNotes("Electrocardiograma en ritmo sinusal normal, FC 72 lpm, sin alteraciones del segmento ST.")
                .doctorComment("Trazado dentro de límites normales. Continuar adherencia al tratamiento y actividad física.")
                .readByPatientAt(now.minusDays(12))
                .build(),
            Document.builder()
                .name("RADIOGRAFIA PANORAMICA DENTAL")
                .type(DocumentType.DIAGNOSTIC_IMAGE)
                .path("1732168105946-RADIOGRAFIA.pdf")
                .patient(user1).uploadBy(doctorDentistry).appointment(apptHist3)
                .clinicalStatus(ResultClinicalStatus.NORMAL)
                .clinicalNotes("Estructuras óseas maxilares íntegras, sin lesiones periapicales activas.")
                .doctorComment("Sin hallazgos patológicos óseos; mantener controles preventivos semestrales.")
                .build(),
            Document.builder()
                .name("RADIOGRAFIA DE TORAX PA Y LATERAL")
                .type(DocumentType.DIAGNOSTIC_IMAGE)
                .path("1732637925160-RADIOGRAFIA.pdf")
                .patient(user1).uploadBy(doctorLab).appointment(apptHist1)
                .clinicalStatus(ResultClinicalStatus.UNREVIEWED)
                .clinicalNotes("Imagen cargada por centro diagnóstico pendiente de lectura por médico tratante.")
                .build(),
            Document.builder()
                .name("HEMOGLOBINA GLICOSILADA HbA1c")
                .type(DocumentType.LABORATORY_RESULT)
                .path("1732168096134-RESULTADO DE LABORATORIO.pdf")
                .patient(user2).uploadBy(doctorLab).appointment(apptHist4)
                .clinicalStatus(ResultClinicalStatus.CRITICAL)
                .clinicalNotes("HbA1c: 8.9%, Glucemia basal: 186 mg/dL.")
                .doctorComment("Requiere ajuste prioritario de dosis de Metformina y refuerzo nutricional en cita presencial de hoy.")
                .build(),
            Document.builder()
                .name("ESPIROMETRIA BASAL Y POSBRONCODILATADOR")
                .type(DocumentType.OTHER)
                .path("1732168088035-RESULTADO DE ESPECIALISTA.pdf")
                .patient(user3).uploadBy(doctorSpecialist).appointment(apptHist5)
                .clinicalStatus(ResultClinicalStatus.NORMAL)
                .clinicalNotes("Respuesta broncodilatadora adecuada tras salbutamol inhalado.")
                .doctorComment("Evolución respiratoria estable; continuar esquema de mantenimiento.")
                .readByPatientAt(now.minusDays(4))
                .build()
        ));

        // 6. Waitlist Entries
        waitlistEntryRepository.saveAll(List.of(
            WaitlistEntry.builder()
                .patient(user1)
                .specialty(MedicalSpecialty.SPECIALIST)
                .preferredModality(AppointmentModality.TELEMEDICINE)
                .preferredTimeOfDay(PreferredTimeOfDay.MORNING)
                .notes("Disponible para teleconsulta antes de las 11:00 AM si se libera un cupo con especialista.")
                .status(WaitlistStatus.NOTIFIED)
                .createdAt(now.minusDays(2))
                .notifiedAt(now.minusHours(4))
                .build(),
            WaitlistEntry.builder()
                .patient(user2)
                .specialty(MedicalSpecialty.LABORATORY)
                .preferredModality(AppointmentModality.IN_PERSON)
                .preferredTimeOfDay(PreferredTimeOfDay.MORNING)
                .notes("Requiere toma de muestra en ayunas a primera hora.")
                .status(WaitlistStatus.ACTIVE)
                .createdAt(now.minusDays(1))
                .build()
        ));

        // 7. Family Delegation (Ana Gomez delegates to Jairo Molano)
        familyDelegationRepository.save(FamilyDelegation.builder()
            .grantor(user3)
            .delegate(user1)
            .relationship("Hermano / Cuidador autorizado")
            .active(true)
            .createdAt(now.minusDays(15))
            .build());

        // 8. Secure Messaging Threads & Messages
        MessageThread thread1 = messageThreadRepository.save(MessageThread.builder()
            .patient(user1)
            .assignedStaff(doctorGeneral)
            .category(MessageCategory.CLINICAL_QUESTION)
            .subject("Consulta sobre horario de toma de Atorvastatina")
            .status(MessageThreadStatus.ANSWERED)
            .estimatedResponseHours(24)
            .createdAt(now.minusDays(3))
            .updatedAt(now.minusDays(2))
            .build());

        secureMessageRepository.saveAll(List.of(
            SecureMessage.builder()
                .thread(thread1).sender(user1)
                .body("Buenos días Dr. Ramirez, ¿puedo tomar la Atorvastatina de 20 mg después de la cena junto con el Losartán de la noche?")
                .createdAt(now.minusDays(3))
                .build(),
            SecureMessage.builder()
                .thread(thread1).sender(doctorGeneral)
                .body("Buenos días Jairo. Sí, puedes tomarla después de la cena sin inconveniente. Recuerda mantener el horario estable y evitar jugo de toronja.")
                .createdAt(now.minusDays(2))
                .build()
        ));

        MessageThread thread2 = messageThreadRepository.save(MessageThread.builder()
            .patient(user1)
            .assignedStaff(support)
            .category(MessageCategory.AUTHORIZATION_INQUIRY)
            .subject("Estado de autorización de interconsulta con Nefrología")
            .status(MessageThreadStatus.OPEN)
            .estimatedResponseHours(12)
            .createdAt(now.minusHours(18))
            .updatedAt(now.minusHours(18))
            .build());

        secureMessageRepository.save(SecureMessage.builder()
            .thread(thread2).sender(user1)
            .body("Hola, solicité autorización para valoración por Nefrología hace tres días. ¿Podrían confirmarme si ya está lista para agendar?")
            .createdAt(now.minusHours(18))
            .build());

        MessageThread thread3 = messageThreadRepository.save(MessageThread.builder()
            .patient(user2)
            .assignedStaff(support)
            .category(MessageCategory.ADMINISTRATIVE_SUPPORT)
            .subject("Actualización de sede preferida en perfil")
            .status(MessageThreadStatus.CLOSED)
            .estimatedResponseHours(24)
            .createdAt(now.minusDays(6))
            .updatedAt(now.minusDays(5))
            .build());

        secureMessageRepository.saveAll(List.of(
            SecureMessage.builder()
                .thread(thread3).sender(user2)
                .body("Necesito confirmar si la Sede Norte atiende medicina general los sábados.")
                .createdAt(now.minusDays(6))
                .build(),
            SecureMessage.builder()
                .thread(thread3).sender(support)
                .body("Confirmado Carlos, la Sede Norte Mi Salud atiende Medicina General de lunes a sábado de 6:00 AM a 6:00 PM.")
                .createdAt(now.minusDays(5))
                .build()
        ));

        // 9. Notifications across roles
        notificationRepository.saveAll(List.of(
            Notification.builder()
                .recipient(user1).type(NotificationType.WAITLIST_AVAILABLE)
                .title("Cupo disponible en lista de espera")
                .message("Se liberó un horario de Medicina Especializada (Telemedicina) acorde a tu preferencia.")
                .linkPath("/patient/appointments/schedule")
                .readFlag(false).createdAt(now.minusHours(4)).build(),
            Notification.builder()
                .recipient(user1).type(NotificationType.MEDICINE_IN_DELIVERY)
                .title("Medicamentos en camino")
                .message("Tu orden #" + ordMedDelivery.getId() + " fue despachada para entrega domiciliaria hoy.")
                .linkPath("/patient/medicines")
                .readFlag(false).createdAt(now.minusHours(6)).build(),
            Notification.builder()
                .recipient(user1).type(NotificationType.MESSAGE_RECEIVED)
                .title("Respuesta del Dr. Jorge Ramirez")
                .message("Tienes una nueva respuesta sobre tu consulta de Atorvastatina.")
                .linkPath("/messages")
                .readFlag(true).createdAt(now.minusDays(2)).build(),
            Notification.builder()
                .recipient(user1).type(NotificationType.RESULT_REVIEWED)
                .title("Resultado evaluado por médico")
                .message("Tu Valoración Cardiología Preventiva fue revisada con estado Normal.")
                .linkPath("/patient/results")
                .readFlag(true).createdAt(now.minusDays(12)).build(),
            Notification.builder()
                .recipient(doctorGeneral).type(NotificationType.APPOINTMENT_BOOKED)
                .title("Paciente en sala de espera")
                .message("Carlos Perez realizó check-in para la cita de las 08:40 AM en Centro Clínico Principal.")
                .linkPath("/medical-staff/day-appointments")
                .readFlag(false).createdAt(now.minusMinutes(12)).build(),
            Notification.builder()
                .recipient(support).type(NotificationType.ORDER_AUTHORIZED)
                .title("Órdenes pendientes con SLA vencido")
                .message("Hay 2 órdenes pendientes de autorización con más de 48 horas de espera.")
                .linkPath("/support-staff/authorizations")
                .readFlag(false).createdAt(now.minusHours(2)).build(),
            Notification.builder()
                .recipient(admin).type(NotificationType.BLOCK_APPROVED)
                .title("Nueva solicitud de bloqueo de agenda")
                .message("La Dra. Laura Fernandez solicitó bloqueo por conferencia académica.")
                .linkPath("/admin/requests")
                .readFlag(false).createdAt(now.minusHours(5)).build()
        ));

        // 10. Schedule Blocks (PENDING, APPROVED, REJECTED)
        LocalDate blockPendingStart = nextWorkday(today.plusDays(10));
        LocalDate blockApprovedStart = nextWorkday(today.plusDays(14));
        LocalDate blockRejectedStart = nextWorkday(today.plusDays(20));

        scheduleBlockRepository.saveAll(List.of(
            ScheduleBlock.builder()
                .doctor(doctorDentistry)
                .startDate(blockPendingStart).endDate(blockPendingStart.plusDays(1))
                .blockType(ScheduleBlockType.CONFERENCE)
                .reason("Jornada de actualización en endodoncia y rehabilitación oral")
                .status(ScheduleBlockStatus.PENDING)
                .createdAt(now.minusHours(5))
                .build(),
            ScheduleBlock.builder()
                .doctor(doctorGeneral)
                .startDate(blockApprovedStart).endDate(blockApprovedStart)
                .startTime(LocalTime.of(14, 0)).endTime(LocalTime.of(18, 0))
                .blockType(ScheduleBlockType.PERSONAL)
                .reason("Comité clínico institucional de hipertensión y riesgo cardiovascular")
                .status(ScheduleBlockStatus.APPROVED)
                .reviewedBy(admin).reviewedAt(now.minusDays(1))
                .reviewNotes("Aprobado sin afectación de citas ya agendadas.")
                .createdAt(now.minusDays(2))
                .build(),
            ScheduleBlock.builder()
                .doctor(doctorLab)
                .startDate(blockRejectedStart).endDate(blockRejectedStart.plusDays(2))
                .blockType(ScheduleBlockType.VACATION)
                .reason("Solicitud de descanso remunerado en pico de demanda diagnóstica")
                .status(ScheduleBlockStatus.REJECTED)
                .reviewedBy(admin).reviewedAt(now.minusDays(2))
                .reviewNotes("Reprogramar para la semana siguiente por cobertura de laboratorio central.")
                .createdAt(now.minusDays(4))
                .build()
        ));

        // 11. Audit Logs for AdminAuditPage
        auditLogRepository.saveAll(List.of(
            AuditLog.builder()
                .userId(user1.getId()).userFullName(user1.getFullName()).role("ROLE_PATIENT")
                .action("LOGIN").resourceType("AUTH").resourceId(user1.getDocumentNumber())
                .httpMethod("POST").requestPath("/api/v1/auth/login").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(now.minusHours(3)).build(),
            AuditLog.builder()
                .userId(support.getId()).userFullName(support.getFullName()).role("ROLE_SUPPORT_STAFF")
                .action("CHECK_IN").resourceType("APPOINTMENT").resourceId("8")
                .httpMethod("POST").requestPath("/api/v1/support-staff/reception/8/check-in").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(now.minusMinutes(12)).build(),
            AuditLog.builder()
                .userId(support.getId()).userFullName(support.getFullName()).role("ROLE_SUPPORT_STAFF")
                .action("AUTHORIZE_ORDER").resourceType("ORDER").resourceId(String.valueOf(ordMedAuth.getId()))
                .httpMethod("POST").requestPath("/api/v1/support-staff/orders/" + ordMedAuth.getId() + "/authorize").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(now.minusDays(4)).build(),
            AuditLog.builder()
                .userId(support.getId()).userFullName(support.getFullName()).role("ROLE_SUPPORT_STAFF")
                .action("DISPATCH_MEDICATION").resourceType("ORDER").resourceId(String.valueOf(ordMedDelivery.getId()))
                .httpMethod("POST").requestPath("/api/v1/support-staff/orders/" + ordMedDelivery.getId() + "/deliver").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(now.minusHours(6)).build(),
            AuditLog.builder()
                .userId(doctorGeneral.getId()).userFullName(doctorGeneral.getFullName()).role("ROLE_MEDICAL_STAFF")
                .action("FINALIZE_ENCOUNTER").resourceType("CLINICAL_ENCOUNTER").resourceId(String.valueOf(apptHist1.getId()))
                .httpMethod("POST").requestPath("/api/v1/medical-staff/appointments/" + apptHist1.getId() + "/finalize").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(LocalDateTime.of(dPast35, LocalTime.of(9, 25))).build(),
            AuditLog.builder()
                .userId(admin.getId()).userFullName(admin.getFullName()).role("ROLE_ADMIN")
                .action("REVIEW_SCHEDULE_BLOCK").resourceType("SCHEDULE_BLOCK").resourceId("2")
                .httpMethod("POST").requestPath("/api/v1/admin/schedule-blocks/2/approve").ipAddress("127.0.0.1")
                .httpStatus(200).timestamp(now.minusDays(1)).build()
        ));

        // Keep unused local reference warning away
        log.debug("Seeded authorized lab order #{} and completed med order #{}", ordLabAuth.getId(), ordMedDone.getId());
    }

    private Order createOrder(
        OrderType type,
        OrderStatus status,
        User patient,
        User doctor,
        User authorizedBy,
        Appointment sourceAppointment,
        LocalDateTime createdAt,
        LocalDateTime authorizedAt,
        LocalDateTime expiresAt,
        String rejectionReason,
        LocalDateTime deliveredAt,
        String deliveryNotes,
        String description,
        List<OrderItem> items
    ) {
        Order order = Order.builder()
            .orderType(type)
            .status(status)
            .patient(patient)
            .doctor(doctor)
            .authorizedBy(authorizedBy)
            .sourceAppointment(sourceAppointment)
            .createdAt(createdAt)
            .authorizedAt(authorizedAt)
            .expiresAt(expiresAt)
            .rejectionReason(rejectionReason)
            .deliveredAt(deliveredAt)
            .deliveryNotes(deliveryNotes)
            .description(description)
            .build();
        for (OrderItem item : items) {
            item.setOrder(order);
            order.getItems().add(item);
        }
        return orderRepository.save(order);
    }

    private OrderItem item(
        String itemName,
        String code,
        String dosage,
        String route,
        String frequency,
        String duration,
        int quantity,
        String instructions
    ) {
        return OrderItem.builder()
            .itemName(itemName)
            .code(code)
            .dosage(dosage)
            .route(route)
            .frequency(frequency)
            .duration(duration)
            .quantity(quantity)
            .instructions(instructions)
            .build();
    }

    private ClinicalEncounter buildEncounter(
        Appointment appt,
        int systolicBp,
        int diastolicBp,
        int heartRate,
        int respiratoryRate,
        double temperature,
        int oxygenSaturation,
        double weightKg,
        double heightCm,
        String chiefComplaint,
        String currentIllness,
        String physicalExam,
        String assessment,
        String primaryCode,
        String primaryName,
        String secondaryDiagnoses,
        String treatmentPlan,
        String patientRecommendations,
        String addendumNotes,
        boolean finalized
    ) {
        LocalDateTime startAt = LocalDateTime.of(appt.getDate(), appt.getTime());
        LocalDateTime endAt = startAt.plusMinutes(20);
        return ClinicalEncounter.builder()
            .appointment(appt)
            .patient(appt.getPatient())
            .doctor(appt.getDoctor())
            .systolicBp(systolicBp)
            .diastolicBp(diastolicBp)
            .heartRate(heartRate)
            .respiratoryRate(respiratoryRate)
            .temperature(temperature)
            .oxygenSaturation(oxygenSaturation)
            .weightKg(weightKg)
            .heightCm(heightCm)
            .chiefComplaint(chiefComplaint)
            .currentIllness(currentIllness)
            .physicalExam(physicalExam)
            .assessment(assessment)
            .primaryDiagnosisCode(primaryCode)
            .primaryDiagnosisName(primaryName)
            .secondaryDiagnoses(secondaryDiagnoses)
            .treatmentPlan(treatmentPlan)
            .patientRecommendations(patientRecommendations)
            .addendumNotes(addendumNotes)
            .finalized(finalized)
            .createdAt(startAt)
            .updatedAt(endAt)
            .finalizedAt(finalized ? endAt : null)
            .build();
    }

    private LocalDate nextWorkday(LocalDate date) {
        return date.getDayOfWeek() == DayOfWeek.SUNDAY ? date.plusDays(1) : date;
    }

    private LocalDate pastWorkday(LocalDate date) {
        return date.getDayOfWeek() == DayOfWeek.SUNDAY ? date.minusDays(1) : date;
    }
}
