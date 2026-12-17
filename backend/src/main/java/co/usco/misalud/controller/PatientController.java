package co.usco.misalud.controller;

import co.usco.misalud.domain.enums.DocumentType;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.dto.request.CreateDelegationRequest;
import co.usco.misalud.dto.request.CreateWaitlistRequest;
import co.usco.misalud.dto.request.RescheduleAppointmentRequest;
import co.usco.misalud.dto.request.ScheduleAppointmentRequest;
import co.usco.misalud.dto.response.AppointmentDto;
import co.usco.misalud.dto.response.AppointmentSummaryDto;
import co.usco.misalud.dto.response.AvailableAppointmentsResponse;
import co.usco.misalud.dto.response.DocumentDto;
import co.usco.misalud.dto.response.FamilyDelegationDto;
import co.usco.misalud.dto.response.OrderDto;
import co.usco.misalud.dto.response.PageResponse;
import co.usco.misalud.dto.response.PatientAppointmentsResponse;
import co.usco.misalud.dto.response.PatientAuthorizationsResponse;
import co.usco.misalud.dto.response.PatientClinicalSummaryDto;
import co.usco.misalud.dto.response.PatientDashboardDto;
import co.usco.misalud.dto.response.PatientDelegationsResponse;
import co.usco.misalud.dto.response.PatientMedicinesResponse;
import co.usco.misalud.dto.response.WaitlistEntryDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AppointmentService;
import co.usco.misalud.service.ClinicalEncounterService;
import co.usco.misalud.service.DashboardService;
import co.usco.misalud.service.DocumentService;
import co.usco.misalud.service.FamilyDelegationService;
import co.usco.misalud.service.OrderService;
import co.usco.misalud.service.UserService;
import co.usco.misalud.service.WaitlistService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/patient")
@RequiredArgsConstructor
public class PatientController {

    private final AppointmentService appointmentService;
    private final OrderService orderService;
    private final DocumentService documentService;
    private final UserService userService;
    private final ClinicalEncounterService clinicalEncounterService;
    private final WaitlistService waitlistService;
    private final DashboardService dashboardService;
    private final FamilyDelegationService familyDelegationService;

    @GetMapping("/delegations")
    public ResponseEntity<PatientDelegationsResponse> getDelegations() {
        return ResponseEntity.ok(familyDelegationService.getDelegations(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/delegations")
    public ResponseEntity<FamilyDelegationDto> grantDelegation(@Valid @RequestBody CreateDelegationRequest request) {
        return ResponseEntity.ok(familyDelegationService.grantDelegation(SecurityUtils.getCurrentUserId(), request));
    }

    @DeleteMapping("/delegations/{id}")
    public ResponseEntity<Void> revokeDelegation(@PathVariable Long id) {
        familyDelegationService.revokeDelegation(SecurityUtils.getCurrentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/delegations/{grantorId}/summary")
    public ResponseEntity<PatientClinicalSummaryDto> getDelegatedSummary(@PathVariable Long grantorId) {
        return ResponseEntity.ok(
            familyDelegationService.getDelegatedPatientSummary(SecurityUtils.getCurrentUserId(), grantorId)
        );
    }

    @GetMapping("/dashboard")
    public ResponseEntity<PatientDashboardDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getPatientDashboard(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/appointments")
    public ResponseEntity<PatientAppointmentsResponse> getAppointments() {
        return ResponseEntity.ok(appointmentService.getPatientAppointments(SecurityUtils.getCurrentUserId()));
    }

    @GetMapping("/appointments/{id}/summary")
    public ResponseEntity<AppointmentSummaryDto> getAppointmentSummary(@PathVariable Long id) {
        return ResponseEntity.ok(
            clinicalEncounterService.getAppointmentSummaryForPatient(SecurityUtils.getCurrentUserId(), id)
        );
    }

    @GetMapping("/appointments/available")
    public ResponseEntity<AvailableAppointmentsResponse> getAvailableAppointments(
        @RequestParam MedicalSpecialty specialty,
        @RequestParam(required = false) Long clinicLocationId
    ) {
        return ResponseEntity.ok(
            appointmentService.getAvailableAppointmentsForPatient(SecurityUtils.getCurrentUserId(), specialty, clinicLocationId)
        );
    }

    @GetMapping("/waitlist")
    public ResponseEntity<java.util.List<WaitlistEntryDto>> getWaitlist() {
        return ResponseEntity.ok(waitlistService.getPatientWaitlist(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/waitlist")
    public ResponseEntity<WaitlistEntryDto> joinWaitlist(@Valid @RequestBody CreateWaitlistRequest request) {
        return ResponseEntity.ok(waitlistService.joinWaitlist(SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/documents/{documentId}/read")
    public ResponseEntity<DocumentDto> markDocumentRead(@PathVariable Long documentId) {
        return ResponseEntity.ok(documentService.markReadByPatient(SecurityUtils.getCurrentUserId(), documentId));
    }

    @DeleteMapping("/waitlist/{id}")
    public ResponseEntity<Void> cancelWaitlist(@PathVariable Long id) {
        waitlistService.cancelWaitlist(SecurityUtils.getCurrentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/appointments/schedule")
    public ResponseEntity<AppointmentDto> scheduleAppointment(@Valid @RequestBody ScheduleAppointmentRequest request) {
        return ResponseEntity.ok(appointmentService.scheduleAppointment(SecurityUtils.getCurrentUserId(), request));
    }

    @PostMapping("/appointments/{id}/cancel")
    public ResponseEntity<Void> cancelAppointment(@PathVariable Long id) {
        appointmentService.cancelAppointment(SecurityUtils.getCurrentUserId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/appointments/{id}/reschedule-options")
    public ResponseEntity<java.util.List<AppointmentDto>> getRescheduleOptions(@PathVariable Long id) {
        return ResponseEntity.ok(appointmentService.getRescheduleOptions(SecurityUtils.getCurrentUserId(), id));
    }

    @PostMapping("/appointments/{id}/reschedule")
    public ResponseEntity<AppointmentDto> rescheduleAppointment(
        @PathVariable Long id,
        @Valid @RequestBody RescheduleAppointmentRequest request
    ) {
        return ResponseEntity.ok(
            appointmentService.rescheduleAppointment(SecurityUtils.getCurrentUserId(), id, request.getNewAppointmentId())
        );
    }

    @GetMapping("/authorizations")
    public ResponseEntity<PatientAuthorizationsResponse> getAuthorizations() {
        return ResponseEntity.ok(orderService.getPatientAuthorizations(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/authorizations/{orderId}/request")
    public ResponseEntity<OrderDto> requestAuthorization(@PathVariable Long orderId) {
        return ResponseEntity.ok(orderService.requestAuthorization(SecurityUtils.getCurrentUserId(), orderId));
    }

    @GetMapping("/documents")
    public ResponseEntity<PageResponse<DocumentDto>> getDocuments(
        @RequestParam(required = false) DocumentType type,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "9") int size
    ) {
        return ResponseEntity.ok(
            documentService.getPatientDocuments(SecurityUtils.getCurrentUserId(), type, page, size)
        );
    }

    @GetMapping("/history")
    public ResponseEntity<PatientClinicalSummaryDto> getHistory(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "3") int size
    ) {
        return ResponseEntity.ok(
            userService.getPatientClinicalSummary(SecurityUtils.getCurrentUserId(), page, size)
        );
    }

    @GetMapping("/medicines")
    public ResponseEntity<PatientMedicinesResponse> getMedicines() {
        return ResponseEntity.ok(orderService.getPatientMedications(SecurityUtils.getCurrentUserId()));
    }

    @PostMapping("/medicines/{orderId}/request-delivery")
    public ResponseEntity<OrderDto> requestMedicineDelivery(@PathVariable Long orderId) {
        return ResponseEntity.ok(orderService.requestMedicationDelivery(SecurityUtils.getCurrentUserId(), orderId));
    }
}
