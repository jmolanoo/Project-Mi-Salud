package co.usco.misalud.service;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ClinicalEncounter;
import co.usco.misalud.domain.entity.Document;
import co.usco.misalud.domain.entity.Order;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.OrderType;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.ClinicalEncounterMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ClinicalEncounterRepository;
import co.usco.misalud.repository.DocumentRepository;
import co.usco.misalud.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class FhirExportService {

    private static final Sort SORT_CREATED_DESC = Sort.by(Sort.Direction.DESC, "createdAt");
    private static final Sort SORT_UPLOAD_DESC = Sort.by(Sort.Direction.DESC, "uploadDate");

    private final AppointmentRepository appointmentRepository;
    private final ClinicalEncounterRepository encounterRepository;
    private final OrderRepository orderRepository;
    private final DocumentRepository documentRepository;

    @Transactional(readOnly = true)
    public Map<String, Object> exportAppointmentBundle(Long requesterId, RoleName role, Long appointmentId) {
        Appointment appt = appointmentRepository.findWithDetailsById(appointmentId)
            .orElseThrow(() -> new ResourceNotFoundException("appointment.notFound", "Appointment not found"));

        authorize(requesterId, role, appt);

        ClinicalEncounter enc = encounterRepository.findByAppointmentId(appointmentId).orElse(null);
        List<Order> orders = orderRepository.findBySourceAppointmentId(appointmentId, SORT_CREATED_DESC);
        List<Document> docs = documentRepository.findByAppointmentId(appointmentId, SORT_UPLOAD_DESC);

        List<Map<String, Object>> entries = new ArrayList<>();
        entries.add(entry("Composition/" + appt.getId(), buildComposition(appt, enc)));
        if (appt.getPatient() != null) {
            entries.add(entry("Patient/" + appt.getPatient().getId(), buildPatientResource(appt.getPatient())));
        }
        entries.add(entry("Practitioner/" + appt.getDoctor().getId(), buildPractitionerResource(appt.getDoctor())));
        entries.add(entry("Encounter/" + appt.getId(), buildEncounterResource(appt)));

        if (enc != null) {
            if (enc.getPrimaryDiagnosisCode() != null && !enc.getPrimaryDiagnosisCode().isBlank()) {
                entries.add(entry("Condition/" + enc.getId(), buildConditionResource(appt, enc)));
            }
            addVitalObservation(entries, appt, "85354-9", "Blood pressure systolic/diastolic",
                enc.getSystolicBp() != null && enc.getDiastolicBp() != null ? enc.getSystolicBp() + "/" + enc.getDiastolicBp() : null, "mmHg");
            addVitalObservation(entries, appt, "8867-4", "Heart rate", enc.getHeartRate(), "/min");
            addVitalObservation(entries, appt, "9279-1", "Respiratory rate", enc.getRespiratoryRate(), "/min");
            addVitalObservation(entries, appt, "8310-5", "Body temperature", enc.getTemperature(), "Cel");
            addVitalObservation(entries, appt, "2708-6", "Oxygen saturation in Arterial blood", enc.getOxygenSaturation(), "%");
            addVitalObservation(entries, appt, "29463-7", "Body weight", enc.getWeightKg(), "kg");
            addVitalObservation(entries, appt, "8302-2", "Body height", enc.getHeightCm(), "cm");
            Double bmi = ClinicalEncounterMapper.computeBmi(enc.getWeightKg(), enc.getHeightCm());
            addVitalObservation(entries, appt, "39156-5", "Body mass index (BMI)", bmi, "kg/m2");
        }

        for (Order o : orders) {
            if (o.getOrderType() == OrderType.MEDICATION) {
                entries.add(entry("MedicationRequest/" + o.getId(), buildMedicationRequest(appt, o)));
            } else {
                entries.add(entry("ServiceRequest/" + o.getId(), buildServiceRequest(appt, o)));
            }
        }

        for (Document d : docs) {
            entries.add(entry("DiagnosticReport/" + d.getId(), buildDiagnosticReport(appt, d)));
        }

        Map<String, Object> bundle = new LinkedHashMap<>();
        bundle.put("resourceType", "Bundle");
        bundle.put("id", "misalud-bundle-" + appt.getId());
        bundle.put("identifier", Map.of("system", "urn:misalud:ihce:colombia", "value", "MS-FHIR-" + appt.getId()));
        bundle.put("type", "document");
        bundle.put("timestamp", java.time.OffsetDateTime.now(ZoneOffset.UTC).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME));
        bundle.put("entry", entries);
        return bundle;
    }

    private void authorize(Long requesterId, RoleName role, Appointment appt) {
        if (role == RoleName.ROLE_ADMIN || role == RoleName.ROLE_SUPPORT_STAFF) {
            return;
        }
        if (role == RoleName.ROLE_PATIENT) {
            if (appt.getPatient() == null || !appt.getPatient().getId().equals(requesterId)) {
                throw new BusinessRuleException("appointment.notOwnedByPatient", "Access denied to FHIR bundle");
            }
            if (appt.getStatus() != AppointmentStatus.FINISHED) {
                throw new BusinessRuleException("appointment.notFinished", "FHIR export is available only for completed appointments");
            }
            return;
        }
        if (role == RoleName.ROLE_MEDICAL_STAFF && appt.getDoctor().getId().equals(requesterId)) {
            return;
        }
        throw new BusinessRuleException("appointment.notAssignedToDoctor", "Access denied to FHIR bundle");
    }

    private Map<String, Object> entry(String fullUrl, Map<String, Object> resource) {
        return Map.of("fullUrl", "urn:misalud:" + fullUrl, "resource", resource);
    }

    private Map<String, Object> buildComposition(Appointment appt, ClinicalEncounter enc) {
        Map<String, Object> comp = new LinkedHashMap<>();
        comp.put("resourceType", "Composition");
        comp.put("id", String.valueOf(appt.getId()));
        comp.put("status", enc != null && enc.isFinalized() ? "final" : "preliminary");
        comp.put("type", Map.of("coding", List.of(Map.of(
            "system", "http://loinc.org",
            "code", "34133-9",
            "display", "Summarization of Episode Note"
        ))));
        comp.put("date", appt.getDate().toString());
        comp.put("title", "Resumen Digital de Atención - Mi Salud (Ley 2015 / IHCE)");
        if (appt.getPatient() != null) {
            comp.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        comp.put("author", List.of(Map.of("reference", "Practitioner/" + appt.getDoctor().getId())));
        comp.put("encounter", Map.of("reference", "Encounter/" + appt.getId()));
        return comp;
    }

    private Map<String, Object> buildPatientResource(User patient) {
        Map<String, Object> p = new LinkedHashMap<>();
        p.put("resourceType", "Patient");
        p.put("id", String.valueOf(patient.getId()));
        p.put("identifier", List.of(Map.of(
            "system", "urn:colombia:doc:" + patient.getDocumentType().toLowerCase(),
            "value", patient.getDocumentNumber()
        )));
        p.put("name", List.of(Map.of(
            "family", patient.getLastName(),
            "given", List.of(patient.getFirstName())
        )));
        p.put("gender", mapGender(patient.getGender()));
        if (patient.getBirthDate() != null) {
            p.put("birthDate", patient.getBirthDate().toString());
        }
        p.put("telecom", List.of(
            Map.of("system", "phone", "value", patient.getPhoneNumber()),
            Map.of("system", "email", "value", patient.getEmail())
        ));
        return p;
    }

    private Map<String, Object> buildPractitionerResource(User doctor) {
        Map<String, Object> pr = new LinkedHashMap<>();
        pr.put("resourceType", "Practitioner");
        pr.put("id", String.valueOf(doctor.getId()));
        if (doctor.getMedicalLicenseNumber() != null) {
            pr.put("identifier", List.of(Map.of("system", "urn:colombia:rethus", "value", doctor.getMedicalLicenseNumber())));
        }
        pr.put("name", List.of(Map.of(
            "family", doctor.getLastName(),
            "given", List.of(doctor.getFirstName())
        )));
        return pr;
    }

    private Map<String, Object> buildEncounterResource(Appointment appt) {
        Map<String, Object> enc = new LinkedHashMap<>();
        enc.put("resourceType", "Encounter");
        enc.put("id", String.valueOf(appt.getId()));
        enc.put("status", appt.getStatus() == AppointmentStatus.FINISHED ? "finished" : "in-progress");
        boolean tele = appt.getModality() == AppointmentModality.TELEMEDICINE;
        enc.put("class", Map.of(
            "system", "http://terminology.hl7.org/CodeSystem/v3-ActCode",
            "code", tele ? "VR" : "AMB",
            "display", tele ? "virtual" : "ambulatory"
        ));
        if (appt.getPatient() != null) {
            enc.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        enc.put("period", Map.of("start", appt.getDate() + "T" + appt.getTime()));
        return enc;
    }

    private Map<String, Object> buildConditionResource(Appointment appt, ClinicalEncounter enc) {
        Map<String, Object> cond = new LinkedHashMap<>();
        cond.put("resourceType", "Condition");
        cond.put("id", String.valueOf(enc.getId()));
        cond.put("code", Map.of("coding", List.of(Map.of(
            "system", "http://hl7.org/fhir/sid/icd-10",
            "code", enc.getPrimaryDiagnosisCode(),
            "display", enc.getPrimaryDiagnosisName() != null ? enc.getPrimaryDiagnosisName() : enc.getPrimaryDiagnosisCode()
        ))));
        if (appt.getPatient() != null) {
            cond.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        cond.put("encounter", Map.of("reference", "Encounter/" + appt.getId()));
        return cond;
    }

    private void addVitalObservation(
        List<Map<String, Object>> entries,
        Appointment appt,
        String loincCode,
        String display,
        Object value,
        String unit
    ) {
        if (value == null) return;
        Map<String, Object> obs = new LinkedHashMap<>();
        obs.put("resourceType", "Observation");
        obs.put("id", "obs-" + appt.getId() + "-" + loincCode);
        obs.put("status", "final");
        obs.put("category", List.of(Map.of("coding", List.of(Map.of(
            "system", "http://terminology.hl7.org/CodeSystem/observation-category",
            "code", "vital-signs"
        )))));
        obs.put("code", Map.of("coding", List.of(Map.of(
            "system", "http://loinc.org",
            "code", loincCode,
            "display", display
        ))));
        if (value instanceof Number num) {
            obs.put("valueQuantity", Map.of("value", num, "unit", unit));
        } else {
            obs.put("valueString", value + " " + unit);
        }
        entries.add(entry("Observation/obs-" + appt.getId() + "-" + loincCode, obs));
    }

    private Map<String, Object> buildMedicationRequest(Appointment appt, Order o) {
        Map<String, Object> mr = new LinkedHashMap<>();
        mr.put("resourceType", "MedicationRequest");
        mr.put("id", String.valueOf(o.getId()));
        mr.put("status", o.getStatus().name().toLowerCase());
        mr.put("intent", "order");
        mr.put("medicationCodeableConcept", Map.of("text", o.getDescription()));
        if (appt.getPatient() != null) {
            mr.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        mr.put("requester", Map.of("reference", "Practitioner/" + o.getDoctor().getId()));
        return mr;
    }

    private Map<String, Object> buildServiceRequest(Appointment appt, Order o) {
        Map<String, Object> sr = new LinkedHashMap<>();
        sr.put("resourceType", "ServiceRequest");
        sr.put("id", String.valueOf(o.getId()));
        sr.put("status", "active");
        sr.put("intent", "order");
        sr.put("code", Map.of("text", o.getDescription()));
        if (appt.getPatient() != null) {
            sr.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        return sr;
    }

    private Map<String, Object> buildDiagnosticReport(Appointment appt, Document d) {
        Map<String, Object> dr = new LinkedHashMap<>();
        dr.put("resourceType", "DiagnosticReport");
        dr.put("id", String.valueOf(d.getId()));
        dr.put("status", d.getClinicalStatus() != null ? d.getClinicalStatus().name().toLowerCase() : "registered");
        dr.put("code", Map.of("text", d.getName()));
        if (d.getDoctorComment() != null) {
            dr.put("conclusion", d.getDoctorComment());
        }
        if (appt.getPatient() != null) {
            dr.put("subject", Map.of("reference", "Patient/" + appt.getPatient().getId()));
        }
        return dr;
    }

    private String mapGender(String gender) {
        if (gender == null) return "unknown";
        String g = gender.trim().toLowerCase();
        if (g.startsWith("m") || g.contains("hombre")) return "male";
        if (g.startsWith("f") || g.contains("mujer")) return "female";
        return "other";
    }
}
