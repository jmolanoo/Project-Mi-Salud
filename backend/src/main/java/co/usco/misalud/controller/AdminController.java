package co.usco.misalud.controller;

import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.dto.request.AdminUpdateUserRequest;
import co.usco.misalud.dto.request.AssignRoleRequest;
import co.usco.misalud.dto.request.RegisterPatientRequest;
import co.usco.misalud.dto.request.RegisterStaffRequest;
import co.usco.misalud.dto.request.ReviewScheduleBlockRequest;
import co.usco.misalud.dto.request.SaveClinicLocationRequest;
import co.usco.misalud.dto.request.UpdateSpecialtyConfigRequest;
import co.usco.misalud.dto.response.AdminAnalyticsDto;
import co.usco.misalud.dto.response.AuditLogDto;
import co.usco.misalud.dto.response.ClinicLocationDto;
import co.usco.misalud.dto.response.PageResponse;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.dto.response.SpecialtyConfigDto;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.dto.response.UserSummaryDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AuditLogService;
import co.usco.misalud.service.CatalogConfigService;
import co.usco.misalud.service.DashboardService;
import co.usco.misalud.service.ScheduleBlockService;
import co.usco.misalud.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final UserService userService;
    private final ScheduleBlockService scheduleBlockService;
    private final CatalogConfigService catalogConfigService;
    private final DashboardService dashboardService;
    private final AuditLogService auditLogService;

    @GetMapping("/audit-logs")
    public ResponseEntity<PageResponse<AuditLogDto>> getAuditLogs(
        @RequestParam(required = false) String action,
        @RequestParam(required = false) String resourceType,
        @RequestParam(required = false) Long userId,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "25") int size
    ) {
        return ResponseEntity.ok(auditLogService.getLogs(action, resourceType, userId, page, size));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<AdminAnalyticsDto> getDashboard() {
        return ResponseEntity.ok(dashboardService.getAdminDashboard());
    }

    @GetMapping("/staff")
    public ResponseEntity<List<UserSummaryDto>> getStaffByRole(
        @RequestParam RoleName role,
        @RequestParam(required = false) String documentNumber
    ) {
        return ResponseEntity.ok(userService.getUsersByRole(role, documentNumber));
    }

    @PostMapping("/staff")
    public ResponseEntity<UserProfileDto> registerStaff(@Valid @RequestBody RegisterStaffRequest request) {
        return ResponseEntity.ok(userService.registerStaff(request));
    }

    @PostMapping("/patients")
    public ResponseEntity<UserProfileDto> registerPatient(@Valid @RequestBody RegisterPatientRequest request) {
        return ResponseEntity.ok(userService.registerPatient(request));
    }

    @GetMapping("/users/search")
    public ResponseEntity<UserSummaryDto> searchUserByDocument(@RequestParam String documentNumber) {
        return ResponseEntity.ok(userService.findByDocumentNumber(documentNumber));
    }

    @PutMapping("/users/{userId}/role")
    public ResponseEntity<UserSummaryDto> assignRole(
        @PathVariable Long userId,
        @Valid @RequestBody AssignRoleRequest request
    ) {
        return ResponseEntity.ok(userService.assignRole(userId, request));
    }

    @GetMapping("/schedule-blocks")
    public ResponseEntity<List<ScheduleBlockDto>> getScheduleBlocks(
        @RequestParam(required = false) ScheduleBlockStatus status
    ) {
        return ResponseEntity.ok(scheduleBlockService.getAdminBlocks(status));
    }

    @PostMapping("/schedule-blocks/{id}/approve")
    public ResponseEntity<ScheduleBlockDto> approveScheduleBlock(
        @PathVariable Long id,
        @Valid @RequestBody(required = false) ReviewScheduleBlockRequest request
    ) {
        return ResponseEntity.ok(scheduleBlockService.approveBlock(SecurityUtils.getCurrentUserId(), id, request));
    }

    @PostMapping("/schedule-blocks/{id}/reject")
    public ResponseEntity<ScheduleBlockDto> rejectScheduleBlock(
        @PathVariable Long id,
        @Valid @RequestBody(required = false) ReviewScheduleBlockRequest request
    ) {
        return ResponseEntity.ok(scheduleBlockService.rejectBlock(SecurityUtils.getCurrentUserId(), id, request));
    }

    @PutMapping("/users/{userId}")
    public ResponseEntity<UserSummaryDto> updateUser(
        @PathVariable Long userId,
        @Valid @RequestBody AdminUpdateUserRequest request
    ) {
        return ResponseEntity.ok(userService.adminUpdateUser(userId, request));
    }

    @PatchMapping("/users/{userId}/active")
    public ResponseEntity<UserSummaryDto> setUserActive(
        @PathVariable Long userId,
        @RequestParam boolean active
    ) {
        return ResponseEntity.ok(userService.setUserActive(SecurityUtils.getCurrentUserId(), userId, active));
    }

    @GetMapping("/locations")
    public ResponseEntity<List<ClinicLocationDto>> getAllLocations() {
        return ResponseEntity.ok(catalogConfigService.getAllLocations());
    }

    @PostMapping("/locations")
    public ResponseEntity<ClinicLocationDto> createLocation(@Valid @RequestBody SaveClinicLocationRequest request) {
        return ResponseEntity.ok(catalogConfigService.createLocation(request));
    }

    @PutMapping("/locations/{id}")
    public ResponseEntity<ClinicLocationDto> updateLocation(
        @PathVariable Long id,
        @Valid @RequestBody SaveClinicLocationRequest request
    ) {
        return ResponseEntity.ok(catalogConfigService.updateLocation(id, request));
    }

    @PatchMapping("/locations/{id}/active")
    public ResponseEntity<ClinicLocationDto> toggleLocationActive(
        @PathVariable Long id,
        @RequestParam boolean active
    ) {
        return ResponseEntity.ok(catalogConfigService.toggleLocationActive(id, active));
    }

    @GetMapping("/specialties")
    public ResponseEntity<List<SpecialtyConfigDto>> getAllSpecialties() {
        return ResponseEntity.ok(catalogConfigService.getAllSpecialties());
    }

    @PutMapping("/specialties/{id}")
    public ResponseEntity<SpecialtyConfigDto> updateSpecialty(
        @PathVariable Long id,
        @Valid @RequestBody UpdateSpecialtyConfigRequest request
    ) {
        return ResponseEntity.ok(catalogConfigService.updateSpecialty(id, request));
    }
}
