package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.dto.request.SaveEncounterRequest;
import co.usco.misalud.dto.response.AppointmentSummaryDto;
import co.usco.misalud.dto.response.ClinicalEncounterDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.mapper.AppointmentMapper;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.mapper.ClinicalEncounterMapper;
import co.usco.misalud.mapper.DocumentMapper;
import co.usco.misalud.mapper.OrderMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.service.ClinicalEncounterService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClinicalEncounterServiceTest {

    @Mock
    private ClinicalEncounterRepository encounterRepository;
    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private DocumentRepository documentRepository;

    private final UserMapper userMapper = new UserMapper();
    @Spy
    private ClinicalEncounterMapper encounterMapper = new ClinicalEncounterMapper(userMapper);
    @Spy
    private AppointmentMapper appointmentMapper = new AppointmentMapper(userMapper, new CatalogMapper(userMapper));
    @Spy
    private OrderMapper orderMapper = new OrderMapper(userMapper);
    @Spy
    private DocumentMapper documentMapper = new DocumentMapper(userMapper);

    @InjectMocks
    private ClinicalEncounterService encounterService;

    @Test
    void saveDraft_computesBmiAndPreventsEditAfterFinalized() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL).build();
        Appointment appt = Appointment.builder()
            .id(50L).date(LocalDate.now()).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.SCHEDULED)
            .doctor(doctor).patient(patient).build();

        when(appointmentRepository.findWithDetailsById(50L)).thenReturn(Optional.of(appt));
        when(encounterRepository.findByAppointmentId(50L)).thenReturn(Optional.empty());
        when(encounterRepository.save(any(ClinicalEncounter.class))).thenAnswer(inv -> {
            ClinicalEncounter e = inv.getArgument(0);
            e.setId(10L);
            return e;
        });

        SaveEncounterRequest req = new SaveEncounterRequest(
            120, 80, 72, 16, 36.5, 98, 70.0, 175.0,
            "Cefalea", "2 días de evolución", "Sin hallazgos neurológicos",
            "Cefalea tensional", "G44.2", "Cefalea debida a tensión", null,
            "Analgésico oral", "Hidratación y descanso"
        );

        ClinicalEncounterDto draft = encounterService.saveDraft(2L, 50L, req);
        assertThat(draft.bmi()).isEqualTo(22.9);
        assertThat(draft.finalized()).isFalse();
        assertThat(draft.primaryDiagnosisCode()).isEqualTo("G44.2");

        ClinicalEncounter finalizedEncounter = ClinicalEncounter.builder()
            .id(10L).appointment(appt).patient(patient).doctor(doctor)
            .finalized(true).finalizedAt(LocalDateTime.now()).build();
        when(encounterRepository.findByAppointmentId(50L)).thenReturn(Optional.of(finalizedEncounter));

        assertThatThrownBy(() -> encounterService.saveDraft(2L, 50L, req))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("encounter.alreadyFinalized");

        ClinicalEncounterDto withAddendum = encounterService.addAddendum(2L, 50L, "Se ajusta dosis");
        assertThat(withAddendum.addendumNotes()).contains("Se ajusta dosis");
        assertThat(withAddendum.addendumNotes()).contains("Dr. Jorge Ramirez");
    }

    @Test
    void getAppointmentSummaryForPatient_finishedAppointment_returnsFullAvs() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        User doctor = User.builder().id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL).build();
        Appointment appt = Appointment.builder()
            .id(60L).date(LocalDate.now().minusDays(1)).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.FINISHED)
            .doctor(doctor).patient(patient).build();
        ClinicalEncounter enc = ClinicalEncounter.builder()
            .id(20L).appointment(appt).patient(patient).doctor(doctor)
            .primaryDiagnosisCode("I10").primaryDiagnosisName("Hipertensión esencial (primaria)")
            .patientRecommendations("Control en 3 meses").finalized(true).build();

        when(appointmentRepository.findWithDetailsById(60L)).thenReturn(Optional.of(appt));
        when(encounterRepository.findByAppointmentId(60L)).thenReturn(Optional.of(enc));
        when(orderRepository.findBySourceAppointmentId(any(), any())).thenReturn(List.of());
        when(documentRepository.findByAppointmentId(any(), any())).thenReturn(List.of());

        AppointmentSummaryDto summary = encounterService.getAppointmentSummaryForPatient(1L, 60L);
        assertThat(summary.encounter().primaryDiagnosisCode()).isEqualTo("I10");
        assertThat(summary.encounter().patientRecommendations()).isEqualTo("Control en 3 meses");
    }
}
