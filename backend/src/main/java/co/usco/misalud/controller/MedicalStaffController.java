package co.usco.misalud.controller;

import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.dto.request.AddendumRequest;
import co.usco.misalud.dto.request.CreateOrderRequest;
import co.usco.misalud.dto.request.CreateScheduleBlockRequest;
import co.usco.misalud.dto.request.ReviewDocumentRequest;
import co.usco.misalud.dto.request.SaveEncounterRequest;
import co.usco.misalud.dto.request.UpdateClinicalProfileRequest;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.dto.response.AppointmentSummaryDto;
import co.usco.misalud.dto.response.ClinicalEncounterDto;
import co.usco.misalud.dto.response.DayAppointmentsResponse;
import co.usco.misalud.dto.response.DoctorCalendarResponse;
import co.usco.misalud.dto.response.DocumentDto;
import co.usco.misalud.dto.response.MedicalDashboardDto;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.PatientClinicalSummaryDto;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AppointmentService;
import co.usco.misalud.service.ClinicalEncounterService;
import co.usco.misalud.service.DashboardService;
import co.usco.misalud.service.DocumentService;
import co.usco.misalud.service.OrderService;
import co.usco.misalud.service.ScheduleBlockService;
import co.usco.misalud.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/medical-staff")
@RequiredArgsConstructor
public class MedicalStaffController {

    private final AppointmentService appointmentService;
    private final OrderService orderService;
    private final DocumentService documentService;
    private final UserService userService;
    private final ClinicalEncounterService clinicalEncounterService;
    private final ScheduleBlockService scheduleBlockService;
    private final DashboardService dashboardService;

    @GetMapping("/dashboard")
    public ResponseEntity<MedicalDashboardDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getMedicalDashboard(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/appointments/today")
    public ResponseEntity<DayAppointmentsResponse> getTodayAppointments() {
        return ResponseEntity.ok(appointmentService.getDoctorTodayAppointments(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/appointments/upcoming")
    public ResponseEntity<List<AppointmentDto>> getUpcomingAppointments() {
        return ResponseEntity.ok(appointmentService.getDoctorUpcomingAppointments(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/appointments/calendar")
    public ResponseEntity<DoctorCalendarResponse> getCalendar(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(
            appointmentService.getDoctorCalendar(SecurityUtils.getCurrentUserId(), startDate, endDate)
        );
    }

    @GetMapping("/appointments/{id}")
    public ResponseEntity<AppointmentDto> getAppointmentDetail(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.getDoctorAppointmentById(SecurityUtils.getCurrentUserId(), id));
    }

    @GetMapping("/appointments/{id}/encounter")
    public ResponseEntity<AppointmentSummaryDto> getAppointmentWorkspace(@PathVariable Long id) {
        return ResponseEntity.ok(clinicalEncounterService.getDoctorWorkspaceSummary(SecurityUtils.getCurrentUserId(), id));
    }

    @PutMapping("/appointments/{id}/encounter")
    public ResponseEntity<ClinicalEncounterDto> saveEncounterDraft(
        @PathVariable Long id,
        @Valid @RequestBody SaveEncounterRequest request
    ) {
        return ResponseEntity.ok(clinicalEncounterService.saveDraft(SecurityUtils.getCurrentUserId(), id, request));
    }

    @PostMapping("/appointments/{id}/encounter/addendum")
    public ResponseEntity<ClinicalEncounterDto> addAddendum(
        @PathVariable Long id,
        @Valid @RequestBody AddendumRequest request
    ) {
        return ResponseEntity.ok(
            clinicalEncounterService.addAddendum(SecurityUtils.getCurrentUserId(), id, request.getNote())
        );
    }

    @PostMapping("/appointments/{id}/orders")
    public ResponseEntity<OrderDto> createOrderForAppointment(
        @PathVariable Long id,
        @Valid @RequestBody CreateOrderRequest request
    ) {
        return ResponseEntity.ok(orderService.createOrderForAppointment(SecurityUtils.getCurrentUserId(), id, request));
    }

    @PostMapping("/appointments/{id}/documents")
    public ResponseEntity<DocumentDto> uploadDocumentForAppointment(
        @PathVariable Long id,
        @RequestParam DocumentType documentType,
        @RequestParam("file") MultipartFile file,
        @RequestParam(required = false) String clinicalNotes
    ) {
        return ResponseEntity.ok(
            documentService.uploadDocumentForAppointment(SecurityUtils.getCurrentUserId(), id, documentType, file, clinicalNotes)
        );
    }

    @PostMapping("/appointments/{id}/start")
    public ResponseEntity<AppointmentDto> startAppointment(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.startAppointment(SecurityUtils.getCurrentUserId(), id));
    }

    @PostMapping("/appointments/{id}/no-show")
    public ResponseEntity<AppointmentDto> markNoShow(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.markNoShowByDoctor(SecurityUtils.getCurrentUserId(), id));
    }

    @PostMapping("/appointments/{id}/finish")
    public ResponseEntity<Void> finishAppointment(@PathVariable Long id) {
        appointmentService.finishAppointment(SecurityUtils.getCurrentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/documents/{documentId}/review")
    public ResponseEntity<DocumentDto> reviewDocument(
        @PathVariable Long documentId,
        @Valid @RequestBody ReviewDocumentRequest request
    ) {
        return ResponseEntity.ok(documentService.reviewDocument(SecurityUtils.getCurrentUserId(), documentId, request));
    }

    @GetMapping("/schedule-blocks")
    public ResponseEntity<List<ScheduleBlockDto>> getScheduleBlocks() {
        return ResponseEntity.ok(scheduleBlockService.getDoctorBlocks(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/schedule-blocks")
    public ResponseEntity<ScheduleBlockDto> requestScheduleBlock(
        @Valid @RequestBody CreateScheduleBlockRequest request
    ) {
        return ResponseEntity.ok(scheduleBlockService.requestBlock(SecurityUtils.getCurrentUserId(), request));
    }

    @DeleteMapping("/schedule-blocks/{id}")
    public ResponseEntity<Void> cancelScheduleBlock(@PathVariable Long id) {
        scheduleBlockService.cancelDoctorBlock(SecurityUtils.getCurrentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/patients")
    public ResponseEntity<List<UserSummaryDto>> getPatients(@RequestParam(required = false) String documentNumber) {
        return ResponseEntity.ok(appointmentService.getDoctorPatients(SecurityUtils.getCurrentUserId(), documentNumber));
    }

    @GetMapping("/patients/{patientId}")
    public ResponseEntity<PatientClinicalSummaryDto> getPatientInformation(
        @PathVariable Long patientId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "3") int size
    ) {
        return ResponseEntity.ok(userService.getPatientClinicalSummary(patientId, page, size));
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
}
