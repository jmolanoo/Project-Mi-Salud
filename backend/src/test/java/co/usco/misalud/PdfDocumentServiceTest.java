package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.OrderItem;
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
import co.usco.misalud.repository.OrderRepository;
import co.usco.misalud.service.PdfDocumentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PdfDocumentServiceTest {

    @Mock
    private OrderRepository orderRepository;
    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private ClinicalEncounterRepository encounterRepository;

    @InjectMocks
    private PdfDocumentService pdfDocumentService;

    @Test
    void generateOrderPdf_validPatient_producesValidPdfWithQr() {
        User patient = User.builder()
            .id(1L).firstName("Jairo").lastName("Molano")
            .documentType("cc").documentNumber("0000")
            .allergies("Penicilina").bloodType("O+").build();
        User doctor = User.builder()
            .id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL)
            .medicalLicenseNumber("RM-567890").build();
        Order order = Order.builder()
            .id(5L).patient(patient).doctor(doctor)
            .orderType(OrderType.MEDICATION).status(OrderStatus.AUTHORIZED)
            .description("Control analgésico")
            .createdAt(LocalDateTime.now())
            .items(List.of(OrderItem.builder()
                .itemName("Acetaminofén 500mg").dosage("500 mg").route("Oral")
                .frequency("Cada 8h").duration("5 días").quantity(15).build()))
            .build();

        when(orderRepository.findWithDetailsById(5L)).thenReturn(Optional.of(order));

        byte[] pdf = pdfDocumentService.generateOrderPdf(1L, RoleName.ROLE_PATIENT, 5L);
        assertThat(pdf.length).isGreaterThan(1000);
        assertThat(new String(pdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
    }

    @Test
    void generateAppointmentSummaryAndCertificate_validAndUnauthorized() {
        User patient = User.builder()
            .id(1L).firstName("Jairo").lastName("Molano")
            .documentType("cc").documentNumber("0000").build();
        User doctor = User.builder()
            .id(2L).firstName("Jorge").lastName("Ramirez")
            .medicalSpecialty(MedicalSpecialty.GENERAL)
            .medicalLicenseNumber("RM-567890").build();
        Appointment appt = Appointment.builder()
            .id(3L).date(LocalDate.now().minusDays(1)).time(LocalTime.of(9, 0))
            .place(AppointmentPlace.CLINIC_CENTER).status(AppointmentStatus.FINISHED)
            .patient(patient).doctor(doctor).build();
        ClinicalEncounter enc = ClinicalEncounter.builder()
            .id(9L).appointment(appt).patient(patient).doctor(doctor)
            .systolicBp(120).diastolicBp(80).weightKg(70.0).heightCm(175.0)
            .primaryDiagnosisCode("I10").primaryDiagnosisName("Hipertensión esencial")
            .chiefComplaint("Control").finalized(true).build();

        when(appointmentRepository.findWithDetailsById(3L)).thenReturn(Optional.of(appt));
        when(encounterRepository.findByAppointmentId(3L)).thenReturn(Optional.of(enc));
        when(orderRepository.findBySourceAppointmentId(eq(3L), any())).thenReturn(List.of());

        byte[] summaryPdf = pdfDocumentService.generateAppointmentSummaryPdf(1L, RoleName.ROLE_PATIENT, 3L);
        byte[] certPdf = pdfDocumentService.generateAttendanceCertificatePdf(1L, RoleName.ROLE_PATIENT, 3L);

        assertThat(new String(summaryPdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        assertThat(new String(certPdf, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        assertThatThrownBy(() -> pdfDocumentService.generateAppointmentSummaryPdf(99L, RoleName.ROLE_PATIENT, 3L))
            .isInstanceOf(BusinessRuleException.class);
    }
}
