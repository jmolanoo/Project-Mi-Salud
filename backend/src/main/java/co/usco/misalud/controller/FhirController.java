package co.usco.misalud.controller;

import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.FhirExportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/fhir")
@RequiredArgsConstructor
public class FhirController {

    private final FhirExportService fhirExportService;

    @GetMapping("/appointments/{appointmentId}/bundle")
    public ResponseEntity<Map<String, Object>> exportAppointmentBundle(@PathVariable Long appointmentId) {
        Map<String, Object> bundle = fhirExportService.exportAppointmentBundle(
            SecurityUtils.getCurrentUserId(),
            SecurityUtils.getCurrentUserRole(),
            appointmentId
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setContentDisposition(
            ContentDisposition.attachment().filename("fhir-bundle-cita-" + appointmentId + ".json").build()
        );
        return ResponseEntity.ok().headers(headers).body(bundle);
    }
}
