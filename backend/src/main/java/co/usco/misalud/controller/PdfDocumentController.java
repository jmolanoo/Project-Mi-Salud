package co.usco.misalud.controller;

import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.PdfDocumentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/pdf")
@RequiredArgsConstructor
public class PdfDocumentController {

    private final PdfDocumentService pdfDocumentService;

    @GetMapping("/orders/{orderId}")
    public ResponseEntity<byte[]> downloadOrderPdf(@PathVariable Long orderId) {
        byte[] pdf = pdfDocumentService.generateOrderPdf(
            SecurityUtils.getCurrentUserId(),
            SecurityUtils.getCurrentUserRole(),
            orderId
        );
        return buildPdfResponse(pdf, "orden-mi-salud-" + orderId + ".pdf");
    }

    @GetMapping("/appointments/{appointmentId}/summary")
    public ResponseEntity<byte[]> downloadSummaryPdf(@PathVariable Long appointmentId) {
        byte[] pdf = pdfDocumentService.generateAppointmentSummaryPdf(
            SecurityUtils.getCurrentUserId(),
            SecurityUtils.getCurrentUserRole(),
            appointmentId
        );
        return buildPdfResponse(pdf, "resumen-clinico-" + appointmentId + ".pdf");
    }

    @GetMapping("/appointments/{appointmentId}/certificate")
    public ResponseEntity<byte[]> downloadCertificatePdf(@PathVariable Long appointmentId) {
        byte[] pdf = pdfDocumentService.generateAttendanceCertificatePdf(
            SecurityUtils.getCurrentUserId(),
            SecurityUtils.getCurrentUserRole(),
            appointmentId
        );
        return buildPdfResponse(pdf, "certificado-asistencia-" + appointmentId + ".pdf");
    }

    private ResponseEntity<byte[]> buildPdfResponse(byte[] pdf, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
