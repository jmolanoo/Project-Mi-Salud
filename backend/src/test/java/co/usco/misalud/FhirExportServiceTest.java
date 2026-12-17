package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.OrderStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.service.FhirExportService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FhirExportServiceTest {

    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private ClinicalEncounterRepository encounterRepository;
    @Mock
    private OrderRepository orderRepository;
    @Mock
    private DocumentRepository documentRepository;

    @InjectMocks
    private FhirExportService fhirExportService;

    @Test
    @SuppressWarnings("unchecked")
    void exportAppointmentBundle_producesValidFhirR4DocumentBundle() {
        User patient = User.builder()
            .id(1L).firstName("Jairo").lastName("Molano")
            .documentType("cc").documentNumber("0000")
            .gender("Male").phoneNumber("3001234050").email("jairo@example.com").build();
        User doctor = User.builder()
            .id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL).medicalLicenseNumber("RM-567890").build();
        Appointment appt = Appointment.builder()
            .id(3L).date(LocalDate.now()).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.FINISHED)
            .patient(patient).doctor(doctor).build();
        ClinicalEncounter enc = ClinicalEncounter.builder()
            .id(8L).appointment(appt).patient(patient).doctor(doctor)
            .systolicBp(120).diastolicBp(80).weightKg(74.0).heightCm(175.0)
            .primaryDiagnosisCode("I10").primaryDiagnosisName("Hipertensión esencial")
            .finalized(true).build();
        Order order = Order.builder()
            .id(5L).patient(patient).doctor(doctor)
            .orderType(OrderType.MEDICATION).status(OrderStatus.AUTHORIZED)
            .description("Losartan 50mg").build();

        when(appointmentRepository.findWithDetailsById(3L)).thenReturn(Optional.of(appt));
        when(encounterRepository.findByAppointmentId(3L)).thenReturn(Optional.of(enc));
        when(orderRepository.findBySourceAppointmentId(eq(3L), any())).thenReturn(List.of(order));
        when(documentRepository.findByAppointmentId(eq(3L), any())).thenReturn(List.of());

        Map<String, Object> bundle = fhirExportService.exportAppointmentBundle(1L, RoleName.ROLE_PATIENT, 3L);
        assertThat(bundle.get("resourceType")).isEqualTo("Bundle");
        assertThat(bundle.get("type")).isEqualTo("document");
        List<Map<String, Object>> entries = (List<Map<String, Object>>) bundle.get("entry");
        assertThat(entries.size()).isGreaterThanOrEqualTo(6);

        assertThatThrownBy(() -> fhirExportService.exportAppointmentBundle(99L, RoleName.ROLE_PATIENT, 3L))
            .isInstanceOf(BusinessRuleException.class);
    }
}
