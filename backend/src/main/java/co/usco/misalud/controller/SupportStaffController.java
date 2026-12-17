package co.usco.misalud.controller;

import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.ConfirmDeliveryRequest;
import co.usco.misalud.dto.request.RegisterPatientRequest;
import co.usco.misalud.dto.request.RejectOrderRequest;
import co.usco.misalud.dto.request.ScheduleAppointmentRequest;
import co.usco.misalud.dto.request.UpdateClinicalProfileRequest;
import co.usco.misalud.dto.request.UpdatePatientRequest;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.dto.response.AvailableAppointmentsResponse;
import co.usco.misalud.dto.response.DocumentDto;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.PatientClinicalSummaryDto;
import co.usco.misalud.dto.response.ReceptionDayResponse;
import co.usco.misalud.dto.response.SupportDashboardDto;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AppointmentService;
import co.usco.misalud.service.DashboardService;
import co.usco.misalud.service.DocumentService;
import co.usco.misalud.service.OrderService;
import co.usco.misalud.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/support-staff")
@RequiredArgsConstructor
public class SupportStaffController {

    private final UserService userService;
    private final OrderService orderService;
    private final DocumentService documentService;
    private final AppointmentService appointmentService;
    private final DashboardService dashboardService;

    @GetMapping("/dashboard")
    public ResponseEntity<SupportDashboardDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getSupportDashboard());
    }

    @GetMapping("/patients")
    public ResponseEntity<List<UserSummaryDto>> getPatients(@RequestParam(required = false) String documentNumber) {
        return ResponseEntity.ok(userService.getUsersByRole(RoleName.ROLE_PATIENT, documentNumber));
    }

    @PostMapping("/patients")
    public ResponseEntity<UserProfileDto> registerPatient(@Valid @RequestBody RegisterPatientRequest request) {
        return ResponseEntity.ok(userService.registerPatient(request));
    }

    @GetMapping("/patients/{patientId}")
    public ResponseEntity<PatientClinicalSummaryDto> getPatientInformation(
        @PathVariable Long patientId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "3") int size
    ) {
        return ResponseEntity.ok(userService.getPatientClinicalSummary(patientId, page, size));
    }

    @PutMapping("/patients/{patientId}")
    public ResponseEntity<UserProfileDto> updatePatientContactInfo(
        @PathVariable Long patientId,
        @Valid @RequestBody UpdatePatientRequest request
    ) {
        return ResponseEntity.ok(userService.updatePatientContactInfo(patientId, request));
    }

    @PutMapping("/patients/{patientId}/clinical-profile")
    public ResponseEntity<UserProfileDto> updateClinicalProfile(
        @PathVariable Long patientId,
        @Valid @RequestBody UpdateClinicalProfileRequest request
    ) {
        return ResponseEntity.ok(userService.updateClinicalProfile(patientId, request));
    }

    @PostMapping("/patients/{patientId}/documents")
    public ResponseEntity<DocumentDto> uploadPatientDocument(
        @PathVariable Long patientId,
        @RequestParam DocumentType documentType,
        @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.ok(
            documentService.uploadDocumentForPatient(SecurityUtils.getCurrentUserId(), patientId, documentType, file)
        );
    }

    @GetMapping("/patients/{patientId}/appointments/available")
    public ResponseEntity<AvailableAppointmentsResponse> getAvailableAppointmentsForPatient(
        @PathVariable Long patientId,
        @RequestParam MedicalSpecialty specialty
    ) {
        return ResponseEntity.ok(appointmentService.getAvailableAppointmentsForPatient(patientId, specialty));
    }

    @PostMapping("/patients/{patientId}/appointments/schedule")
    public ResponseEntity<AppointmentDto> scheduleAppointmentForPatient(
        @PathVariable Long patientId,
        @Valid @RequestBody ScheduleAppointmentRequest request
    ) {
        return ResponseEntity.ok(appointmentService.scheduleAppointment(patientId, request));
    }

    @PostMapping("/patients/{patientId}/appointments/{appointmentId}/cancel")
    public ResponseEntity<Void> cancelAppointmentForPatient(
        @PathVariable Long patientId,
        @PathVariable Long appointmentId
    ) {
        appointmentService.cancelAppointment(patientId, appointmentId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/appointments/today")
    public ResponseEntity<ReceptionDayResponse> getTodayAppointments() {
        return ResponseEntity.ok(appointmentService.getReceptionTodayAppointments());
    }

    @PostMapping("/appointments/{id}/check-in")
    public ResponseEntity<AppointmentDto> checkInAppointment(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.checkInAppointment(id));
    }

    @PostMapping("/appointments/{id}/no-show")
    public ResponseEntity<AppointmentDto> markNoShow(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.markNoShowBySupport(id));
    }

    @GetMapping("/authorizations/pending")
    public ResponseEntity<List<OrderDto>> getPendingAuthorizations() {
        return ResponseEntity.ok(orderService.getAllPendingOrders());
    }

    @PostMapping("/authorizations/{orderId}/authorize")
    public ResponseEntity<OrderDto> authorizeOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(orderService.authorizeOrder(SecurityUtils.getCurrentUserId(), orderId));
    }

    @PostMapping("/authorizations/{orderId}/reject")
    public ResponseEntity<OrderDto> rejectOrder(
        @PathVariable Long orderId,
        @Valid @RequestBody RejectOrderRequest request
    ) {
        return ResponseEntity.ok(orderService.rejectOrder(SecurityUtils.getCurrentUserId(), orderId, request.getReason()));
    }

    @GetMapping("/medicines/in-delivery")
    public ResponseEntity<List<OrderDto>> getInDeliveryMedications() {
        return ResponseEntity.ok(orderService.getInDeliveryMedicationOrders());
    }

    @PostMapping("/medicines/{orderId}/confirm-delivery")
    public ResponseEntity<OrderDto> confirmMedicationDelivery(
        @PathVariable Long orderId,
        @RequestBody(required = false) ConfirmDeliveryRequest request
    ) {
        String notes = request != null ? request.getDeliveryNotes() : null;
        return ResponseEntity.ok(orderService.confirmMedicationDelivery(SecurityUtils.getCurrentUserId(), orderId, notes));
    }
}
