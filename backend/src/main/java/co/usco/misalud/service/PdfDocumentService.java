package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.OrderItem;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.ClinicalEncounterMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.OrderRepository;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.imageio.ImageIO;
import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PdfDocumentService {

    private static final Color BRAND_GREEN = new Color(94, 176, 139);
    private static final Color DARK_TEXT = new Color(48, 52, 50);
    private static final Color LIGHT_BG = new Color(245, 248, 247);
    private static final Color ALERT_RED_BG = new Color(253, 237, 237);
    private static final Font FONT_TITLE = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, Color.WHITE);
    private static final Font FONT_SUBTITLE = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.WHITE);
    private static final Font FONT_SECTION = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, DARK_TEXT);
    private static final Font FONT_LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, DARK_TEXT);
    private static final Font FONT_BODY = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.BLACK);
    private static final Font FONT_SMALL = FontFactory.getFont(FontFactory.HELVETICA, 8, Color.DARK_GRAY);
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter D_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final Sort SORT_CREATED_DESC = Sort.by(Sort.Direction.DESC, "createdAt");

    private final OrderRepository orderRepository;
    private final AppointmentRepository appointmentRepository;
    private final ClinicalEncounterRepository encounterRepository;

    @Transactional(readOnly = true)
    public byte[] generateOrderPdf(Long requesterId, RoleName requesterRole, Long orderId) {
        Order order = orderRepository.findWithDetailsById(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("order.notFound", "Order not found"));

        authorizeOrderAccess(requesterId, requesterRole, order);

        String radicado = "MS-ORD-" + order.getId();
        String hash = shortHash(radicado + "|" + order.getPatient().getId() + "|" + order.getCreatedAt());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.LETTER, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            addBrandHeader(doc, "ORDEN MÉDICA Y FÓRMULA OFICIAL", radicado);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidthPercentage(100);
            meta.setSpacingBefore(10);
            addKvCell(meta, "Tipo de Orden", String.valueOf(order.getOrderType()));
            addKvCell(meta, "Estado", String.valueOf(order.getStatus()));
            addKvCell(meta, "Fecha de Emisión", order.getCreatedAt() != null ? order.getCreatedAt().format(DT_FMT) : "-");
            addKvCell(meta, "Vigencia", order.getExpiresAt() != null ? order.getExpiresAt().format(DT_FMT) : "Sin vencimiento");
            doc.add(meta);

            addPatientBlock(doc, order.getPatient());

            addSectionTitle(doc, "Descripción Clínica");
            Paragraph desc = new Paragraph(order.getDescription(), FONT_BODY);
            desc.setSpacingAfter(8);
            doc.add(desc);

            if (order.getItems() != null && !order.getItems().isEmpty()) {
                addSectionTitle(doc, "Ítems Estructurados (Prescripción / CUPS)");
                PdfPTable itemsTable = new PdfPTable(new float[]{2.5f, 1.3f, 1.5f, 1.3f, 0.9f, 2.0f});
                itemsTable.setWidthPercentage(100);
                itemsTable.setSpacingBefore(4);
                addTableHeader(itemsTable, "Medicamento / Procedimiento", "Dosis / Vía", "Frecuencia", "Duración", "Cant.", "Indicaciones");
                for (OrderItem item : order.getItems()) {
                    String nameText = item.getItemName() + (item.getCode() != null ? " [" + item.getCode() + "]" : "");
                    String doseRoute = safe(item.getDosage()) + (item.getRoute() != null ? " (" + item.getRoute() + ")" : "");
                    addBodyCell(itemsTable, nameText);
                    addBodyCell(itemsTable, doseRoute.isBlank() ? "-" : doseRoute);
                    addBodyCell(itemsTable, safeOrDash(item.getFrequency()));
                    addBodyCell(itemsTable, safeOrDash(item.getDuration()));
                    addBodyCell(itemsTable, item.getQuantity() != null ? String.valueOf(item.getQuantity()) : "-");
                    addBodyCell(itemsTable, safeOrDash(item.getInstructions()));
                }
                doc.add(itemsTable);
            }

            if (order.getAuthorizedBy() != null) {
                addSectionTitle(doc, "Autorización Administrativa");
                Paragraph authP = new Paragraph(
                    "Autorizado por: " + fullName(order.getAuthorizedBy())
                        + (order.getAuthorizedAt() != null ? " el " + order.getAuthorizedAt().format(DT_FMT) : ""),
                    FONT_BODY
                );
                doc.add(authP);
            }

            addDoctorFooterWithQr(doc, order.getDoctor(), radicado, hash);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate order PDF", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateAppointmentSummaryPdf(Long requesterId, RoleName requesterRole, Long appointmentId) {
        Appointment appt = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        authorizeAppointmentAccess(requesterId, requesterRole, appt);

        ClinicalEncounter enc = encounterRepository.findByAppointmentId(appointmentId).orElse(null);
        List<Order> visitOrders = orderRepository.findBySourceAppointmentId(appointmentId, SORT_CREATED_DESC);

        String radicado = "MS-HCE-" + appt.getId();
        String hash = shortHash(radicado + "|" + appt.getDate() + "|" + appt.getDoctor().getId());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.LETTER, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            addBrandHeader(doc, "RESUMEN DE HISTORIA CLÍNICA (AVS · Res. 1995)", radicado);

            PdfPTable meta = new PdfPTable(2);
            meta.setWidthPercentage(100);
            meta.setSpacingBefore(10);
            addKvCell(meta, "Fecha y Hora", appt.getDate().format(D_FMT) + " " + appt.getTime());
            addKvCell(meta, "Especialidad", appt.getDoctor().getMedicalSpecialty() != null ? appt.getDoctor().getMedicalSpecialty().name() : "-");
            addKvCell(meta, "Modalidad", appt.getModality() == AppointmentModality.TELEMEDICINE ? "Telemedicina" : "Presencial");
            addKvCell(meta, "Sede / Lugar", appt.getClinicLocation() != null ? appt.getClinicLocation().getName() : String.valueOf(appt.getPlace()));
            doc.add(meta);

            if (appt.getPatient() != null) {
                addPatientBlock(doc, appt.getPatient());
            }

            if (enc != null) {
                addSectionTitle(doc, "Signos Vitales");
                PdfPTable vitals = new PdfPTable(4);
                vitals.setWidthPercentage(100);
                vitals.setSpacingBefore(4);
                addKvCell(vitals, "Presión Arterial", enc.getSystolicBp() != null && enc.getDiastolicBp() != null ? enc.getSystolicBp() + "/" + enc.getDiastolicBp() + " mmHg" : "-");
                addKvCell(vitals, "FC / FR", (enc.getHeartRate() != null ? enc.getHeartRate() + " lpm" : "-") + " / " + (enc.getRespiratoryRate() != null ? enc.getRespiratoryRate() + " rpm" : "-"));
                addKvCell(vitals, "Temp / SpO2", (enc.getTemperature() != null ? enc.getTemperature() + " °C" : "-") + " / " + (enc.getOxygenSaturation() != null ? enc.getOxygenSaturation() + "%" : "-"));
                Double encBmi = ClinicalEncounterMapper.computeBmi(enc.getWeightKg(), enc.getHeightCm());
                addKvCell(vitals, "Peso / Talla / IMC", (enc.getWeightKg() != null ? enc.getWeightKg() + " kg" : "-") + " / " + (enc.getHeightCm() != null ? enc.getHeightCm() + " cm" : "-") + (encBmi != null ? " (IMC " + encBmi + ")" : ""));
                doc.add(vitals);

                addSectionTitle(doc, "Diagnóstico y Evolución SOAP");
                if (enc.getPrimaryDiagnosisCode() != null) {
                    Paragraph dx = new Paragraph(
                        "Diagnóstico Principal (CIE-10): [" + enc.getPrimaryDiagnosisCode() + "] " + safe(enc.getPrimaryDiagnosisName()),
                        FONT_LABEL
                    );
                    dx.setSpacingAfter(4);
                    doc.add(dx);
                }
                addSoapParagraph(doc, "Motivo de consulta", enc.getChiefComplaint());
                addSoapParagraph(doc, "Enfermedad actual", enc.getCurrentIllness());
                addSoapParagraph(doc, "Examen físico", enc.getPhysicalExam());
                addSoapParagraph(doc, "Análisis clínico", enc.getAssessment());
                addSoapParagraph(doc, "Diagnósticos secundarios", enc.getSecondaryDiagnoses());
                addSoapParagraph(doc, "Plan de manejo", enc.getTreatmentPlan());
                addSoapParagraph(doc, "Recomendaciones para el paciente", enc.getPatientRecommendations());
                addSoapParagraph(doc, "Notas aclaratorias (Addendum)", enc.getAddendumNotes());
            } else {
                addSectionTitle(doc, "Estado Clínico");
                doc.add(new Paragraph("Esta consulta aún no registra evolución clínica diligenciada.", FONT_BODY));
            }

            if (!visitOrders.isEmpty()) {
                addSectionTitle(doc, "Órdenes Emitidas en la Consulta");
                for (Order o : visitOrders) {
                    Paragraph op = new Paragraph(
                        "• [" + o.getOrderType() + " · " + o.getStatus() + "] #" + o.getId() + ": " + o.getDescription(),
                        FONT_BODY
                    );
                    op.setSpacingAfter(3);
                    doc.add(op);
                }
            }

            addDoctorFooterWithQr(doc, appt.getDoctor(), radicado, hash);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate appointment summary PDF", ex);
        }
    }

    @Transactional(readOnly = true)
    public byte[] generateAttendanceCertificatePdf(Long requesterId, RoleName requesterRole, Long appointmentId) {
        Appointment appt = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        authorizeAppointmentAccess(requesterId, requesterRole, appt);

        String radicado = "MS-CERT-" + appt.getId();
        String hash = shortHash(radicado + "|" + appt.getDate() + "|" + appt.getTime());

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.LETTER, 42, 42, 42, 42);
            PdfWriter.getInstance(doc, out);
            doc.open();

            addBrandHeader(doc, "CERTIFICADO DE ASISTENCIA MÉDICA", radicado);

            Paragraph intro = new Paragraph(
                "\nLA IPS DIGITAL MI SALUD CERTIFICA QUE:\n",
                FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, DARK_TEXT)
            );
            intro.setAlignment(Element.ALIGN_CENTER);
            intro.setSpacingBefore(18);
            intro.setSpacingAfter(14);
            doc.add(intro);

            User patient = appt.getPatient();
            String patientDesc = patient != null
                ? fullName(patient) + " (" + patient.getDocumentType().toUpperCase() + " " + patient.getDocumentNumber() + ")"
                : "Paciente";
            String specialty = appt.getDoctor().getMedicalSpecialty() != null ? appt.getDoctor().getMedicalSpecialty().name() : "GENERAL";
            String place = appt.getModality() == AppointmentModality.TELEMEDICINE
                ? "Telemedicina"
                : (appt.getClinicLocation() != null ? appt.getClinicLocation().getName() : String.valueOf(appt.getPlace()));

            Paragraph body = new Paragraph(
                "El(la) usuario(a) " + patientDesc + " asistió a consulta médica de especialidad "
                    + specialty + " el día " + appt.getDate().format(D_FMT) + " a las " + appt.getTime()
                    + " en modalidad/sede: " + place + ", siendo atendido(a) por el(la) profesional "
                    + fullName(appt.getDoctor()) + ".",
                FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK)
            );
            body.setLeading(18);
            body.setSpacingAfter(20);
            doc.add(body);

            Paragraph issued = new Paragraph(
                "Se expide a solicitud del interesado el " + LocalDateTime.now().format(DT_FMT) + ".",
                FONT_BODY
            );
            issued.setSpacingAfter(18);
            doc.add(issued);

            addDoctorFooterWithQr(doc, appt.getDoctor(), radicado, hash);
            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate attendance certificate PDF", ex);
        }
    }

    private void authorizeOrderAccess(Long requesterId, RoleName role, Order order) {
        if (role == RoleName.ROLE_ADMIN || role == RoleName.ROLE_SUPPORT_STAFF) {
            return;
        }
        if (role == RoleName.ROLE_PATIENT && order.getPatient().getId().equals(requesterId)) {
            return;
        }
        if (role == RoleName.ROLE_MEDICAL_STAFF && order.getDoctor().getId().equals(requesterId)) {
            return;
        }
        throw new BusinessRuleException("order.notOwnedByPatient", "Access denied to order PDF");
    }

    private void authorizeAppointmentAccess(Long requesterId, RoleName role, Appointment appt) {
        if (role == RoleName.ROLE_ADMIN || role == RoleName.ROLE_SUPPORT_STAFF) {
            return;
        }
        if (role == RoleName.ROLE_PATIENT) {
            if (appt.getPatient() == null || !appt.getPatient().getId().equals(requesterId)) {
                throw new BusinessRuleException("appointment.notOwnedByPatient", "Access denied to appointment PDF");
            }
            if (appt.getStatus() != AppointmentStatus.FINISHED) {
                throw new BusinessRuleException("appointment.notFinished", "Certificate and summary PDF are available only after completion");
            }
            return;
        }
        if (role == RoleName.ROLE_MEDICAL_STAFF && appt.getDoctor().getId().equals(requesterId)) {
            return;
        }
        throw new BusinessRuleException("appointment.notAssignedToDoctor", "Access denied to appointment PDF");
    }

    private void addBrandHeader(Document doc, String titleText, String radicado) throws Exception {
        PdfPTable header = new PdfPTable(new float[]{3f, 1.4f});
        header.setWidthPercentage(100);

        PdfPCell left = new PdfPCell();
        left.setBackgroundColor(BRAND_GREEN);
        left.setBorder(Rectangle.NO_BORDER);
        left.setPadding(12);
        left.addElement(new Paragraph("MI SALUD · IPS DIGITAL", FONT_TITLE));
        left.addElement(new Paragraph(titleText, FONT_SUBTITLE));

        PdfPCell right = new PdfPCell();
        right.setBackgroundColor(BRAND_GREEN);
        right.setBorder(Rectangle.NO_BORDER);
        right.setPadding(12);
        right.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Paragraph radP = new Paragraph("Radicado: " + radicado, FONT_SUBTITLE);
        radP.setAlignment(Element.ALIGN_RIGHT);
        Paragraph genP = new Paragraph("Emitido: " + LocalDateTime.now().format(DT_FMT), FONT_SUBTITLE);
        genP.setAlignment(Element.ALIGN_RIGHT);
        right.addElement(radP);
        right.addElement(genP);

        header.addCell(left);
        header.addCell(right);
        doc.add(header);
    }

    private void addPatientBlock(Document doc, User patient) throws Exception {
        addSectionTitle(doc, "Información del Paciente");
        PdfPTable t = new PdfPTable(2);
        t.setWidthPercentage(100);
        t.setSpacingBefore(4);
        addKvCell(t, "Nombre Completo", fullName(patient));
        addKvCell(t, "Documento", patient.getDocumentType().toUpperCase() + " " + patient.getDocumentNumber());
        addKvCell(t, "Régimen / EPS", safeOrDash(patient.getInsuranceRegime()));
        addKvCell(t, "Grupo Sanguíneo", safeOrDash(patient.getBloodType()));
        doc.add(t);

        if (patient.getAllergies() != null && !patient.getAllergies().isBlank()) {
            PdfPTable alert = new PdfPTable(1);
            alert.setWidthPercentage(100);
            alert.setSpacingBefore(4);
            PdfPCell c = new PdfPCell(new Phrase("ALERTA DE ALERGIAS: " + patient.getAllergies(), FONT_LABEL));
            c.setBackgroundColor(ALERT_RED_BG);
            c.setPadding(6);
            alert.addCell(c);
            doc.add(alert);
        }
    }

    private void addDoctorFooterWithQr(Document doc, User doctor, String radicado, String hash) throws Exception {
        PdfPTable footer = new PdfPTable(new float[]{3.5f, 1f});
        footer.setWidthPercentage(100);
        footer.setSpacingBefore(18);

        PdfPCell info = new PdfPCell();
        info.setBorder(Rectangle.TOP);
        info.setPaddingTop(10);
        info.addElement(new Paragraph("Profesional Responsable: " + fullName(doctor), FONT_LABEL));
        info.addElement(new Paragraph(
            "Registro Médico: " + safeOrDash(doctor.getMedicalLicenseNumber())
                + "  |  Especialidad: " + (doctor.getMedicalSpecialty() != null ? doctor.getMedicalSpecialty().name() : "-"),
            FONT_SMALL
        ));
        info.addElement(new Paragraph("Código de Verificación Digital: " + radicado + "-" + hash, FONT_SMALL));

        PdfPCell qrCell = new PdfPCell();
        qrCell.setBorder(Rectangle.TOP);
        qrCell.setPaddingTop(6);
        qrCell.setHorizontalAlignment(Element.ALIGN_RIGHT);
        Image qr = buildQrImage("MISALUD|" + radicado + "|" + hash);
        qr.scaleAbsolute(76, 76);
        qrCell.addElement(qr);

        footer.addCell(info);
        footer.addCell(qrCell);
        doc.add(footer);
    }

    private Image buildQrImage(String content) throws Exception {
        QRCodeWriter writer = new QRCodeWriter();
        BitMatrix matrix = writer.encode(content, BarcodeFormat.QR_CODE, 140, 140);
        BufferedImage img = new BufferedImage(matrix.getWidth(), matrix.getHeight(), BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < matrix.getWidth(); x++) {
            for (int y = 0; y < matrix.getHeight(); y++) {
                img.setRGB(x, y, matrix.get(x, y) ? 0x000000 : 0xFFFFFF);
            }
        }
        ByteArrayOutputStream pngOut = new ByteArrayOutputStream();
        ImageIO.write(img, "png", pngOut);
        return Image.getInstance(pngOut.toByteArray());
    }

    private void addSectionTitle(Document doc, String title) throws Exception {
        Paragraph p = new Paragraph(title, FONT_SECTION);
        p.setSpacingBefore(10);
        p.setSpacingAfter(3);
        doc.add(p);
    }

    private void addSoapParagraph(Document doc, String label, String value) throws Exception {
        if (value == null || value.isBlank()) {
            return;
        }
        Paragraph p = new Paragraph();
        p.add(new Phrase(label + ": ", FONT_LABEL));
        p.add(new Phrase(value, FONT_BODY));
        p.setSpacingAfter(4);
        doc.add(p);
    }

    private void addKvCell(PdfPTable table, String key, String value) {
        PdfPCell cell = new PdfPCell();
        cell.setBackgroundColor(LIGHT_BG);
        cell.setPadding(6);
        Phrase p = new Phrase();
        p.add(new Phrase(key + ": ", FONT_LABEL));
        p.add(new Phrase(value, FONT_BODY));
        cell.addElement(p);
        table.addCell(cell);
    }

    private void addTableHeader(PdfPTable table, String... headers) {
        for (String h : headers) {
            PdfPCell cell = new PdfPCell(new Phrase(h, FONT_SUBTITLE));
            cell.setBackgroundColor(DARK_TEXT);
            cell.setPadding(5);
            table.addCell(cell);
        }
    }

    private void addBodyCell(PdfPTable table, String text) {
        PdfPCell cell = new PdfPCell(new Phrase(text, FONT_SMALL));
        cell.setPadding(5);
        table.addCell(cell);
    }

    private String fullName(User user) {
        if (user == null) return "-";
        return (safe(user.getFirstName()) + " " + safe(user.getLastName())).trim();
    }

    private String safe(String s) {
        return s == null ? "" : s;
    }

    private String safeOrDash(String s) {
        return (s == null || s.isBlank()) ? "-" : s;
    }

    private String shortHash(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest).substring(0, 10).toUpperCase();
        } catch (Exception ex) {
            return "VERIFIED";
        }
    }
}
