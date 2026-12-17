package co.usco.misalud.service;

import co.usco.misalud.dto.response.CatalogEntryDto;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class ClinicalCatalogService {

    private static final List<CatalogEntryDto> ICD10_CATALOG = List.of(
        new CatalogEntryDto("I10", "Hipertensión esencial (primaria)", "Cardiovascular"),
        new CatalogEntryDto("I11.9", "Enfermedad cardíaca hipertensiva sin insuficiencia cardíaca", "Cardiovascular"),
        new CatalogEntryDto("I25.9", "Enfermedad isquémica crónica del corazón", "Cardiovascular"),
        new CatalogEntryDto("E11.9", "Diabetes mellitus tipo 2, sin complicaciones", "Endocrino"),
        new CatalogEntryDto("E11.6", "Diabetes mellitus tipo 2 con otras complicaciones especificadas", "Endocrino"),
        new CatalogEntryDto("E03.9", "Hipotiroidismo, no especificado", "Endocrino"),
        new CatalogEntryDto("E66.9", "Obesidad, no especificada", "Endocrino"),
        new CatalogEntryDto("E78.5", "Hiperlipidemia, no especificada", "Endocrino"),
        new CatalogEntryDto("J00", "Rinofaringitis aguda (resfriado común)", "Respiratorio"),
        new CatalogEntryDto("J02.9", "Faringitis aguda, no especificada", "Respiratorio"),
        new CatalogEntryDto("J03.9", "Amigdalitis aguda, no especificada", "Respiratorio"),
        new CatalogEntryDto("J06.9", "Infección aguda de las vías respiratorias superiores", "Respiratorio"),
        new CatalogEntryDto("J20.9", "Bronquitis aguda, no especificada", "Respiratorio"),
        new CatalogEntryDto("J45.9", "Asma, no especificada", "Respiratorio"),
        new CatalogEntryDto("K21.9", "Enfermedad por reflujo gastroesofágico sin esofagitis", "Digestivo"),
        new CatalogEntryDto("K29.7", "Gastritis, no especificada", "Digestivo"),
        new CatalogEntryDto("K30", "Dispepsia funcional", "Digestivo"),
        new CatalogEntryDto("K52.9", "Gastroenteritis y colitis no infecciosas", "Digestivo"),
        new CatalogEntryDto("K80.2", "Cálculo de la vesícula biliar sin colecistitis", "Digestivo"),
        new CatalogEntryDto("K40.9", "Hernia inguinal unilateral sin obstrucción ni gangrena", "Digestivo"),
        new CatalogEntryDto("N39.0", "Infección de vías urinarias, sitio no especificado", "Genitourinario"),
        new CatalogEntryDto("N18.9", "Enfermedad renal crónica, no especificada", "Genitourinario"),
        new CatalogEntryDto("M54.5", "Lumbago no especificado", "Osteomuscular"),
        new CatalogEntryDto("M54.2", "Cervicalgia", "Osteomuscular"),
        new CatalogEntryDto("M17.9", "Gonartrosis (osteoartritis de rodilla), no especificada", "Osteomuscular"),
        new CatalogEntryDto("M79.1", "Mialgia", "Osteomuscular"),
        new CatalogEntryDto("G43.9", "Migraña, no especificada", "Neurológico"),
        new CatalogEntryDto("G44.2", "Cefalea debida a tensión", "Neurológico"),
        new CatalogEntryDto("R51", "Cefalea", "Síntomas"),
        new CatalogEntryDto("R10.4", "Otros dolores abdominales y los no especificados", "Síntomas"),
        new CatalogEntryDto("R50.9", "Fiebre, no especificada", "Síntomas"),
        new CatalogEntryDto("R05", "Tos", "Síntomas"),
        new CatalogEntryDto("F32.9", "Episodio depresivo, no especificado", "Salud Mental"),
        new CatalogEntryDto("F41.1", "Trastorno de ansiedad generalizada", "Salud Mental"),
        new CatalogEntryDto("F51.0", "Insomnio no orgánico", "Salud Mental"),
        new CatalogEntryDto("L20.9", "Dermatitis atópica, no especificada", "Dermatología"),
        new CatalogEntryDto("L50.9", "Urticaria, no especificada", "Dermatología"),
        new CatalogEntryDto("K02.9", "Caries dental, no especificada", "Odontología"),
        new CatalogEntryDto("K05.1", "Gingivitis crónica", "Odontología"),
        new CatalogEntryDto("K04.7", "Absceso periapical sin fístula", "Odontología"),
        new CatalogEntryDto("D50.9", "Anemia por deficiencia de hierro, sin otra especificación", "Hematología"),
        new CatalogEntryDto("Z00.0", "Examen médico general (control preventivo)", "Preventivo"),
        new CatalogEntryDto("Z01.2", "Examen odontológico", "Preventivo")
    );

    private static final List<CatalogEntryDto> CUPS_CATALOG = List.of(
        new CatalogEntryDto("890201", "Consulta de primera vez por medicina general", "Consulta"),
        new CatalogEntryDto("890301", "Consulta de control o seguimiento por medicina general", "Consulta"),
        new CatalogEntryDto("890202", "Consulta de primera vez por medicina especializada", "Especialista"),
        new CatalogEntryDto("890302", "Consulta de control por medicina especializada", "Especialista"),
        new CatalogEntryDto("890203", "Consulta de primera vez por odontología general", "Odontología"),
        new CatalogEntryDto("902210", "Hemograma IV (hemoglobina, hematocrito, recuento leucocitario y plaquetas)", "Laboratorio"),
        new CatalogEntryDto("903841", "Glucosa en suero (glicemia basal)", "Laboratorio"),
        new CatalogEntryDto("903426", "Hemoglobina glicosilada (HbA1c)", "Laboratorio"),
        new CatalogEntryDto("903868", "Perfil lipídico completo (colesterol total, HDL, LDL, triglicéridos)", "Laboratorio"),
        new CatalogEntryDto("903825", "Creatinina en suero", "Laboratorio"),
        new CatalogEntryDto("903856", "Nitrógeno ureico (BUN)", "Laboratorio"),
        new CatalogEntryDto("903866", "Transaminasa glutámico oxalacética (AST / TGO)", "Laboratorio"),
        new CatalogEntryDto("903867", "Transaminasa glutámico pirúvica (ALT / TGP)", "Laboratorio"),
        new CatalogEntryDto("903809", "Bilirrubinas total y directa", "Laboratorio"),
        new CatalogEntryDto("904902", "Hormona estimulante del tiroides (TSH)", "Laboratorio"),
        new CatalogEntryDto("907106", "Uroanálisis completo con sedimento y densidad", "Laboratorio"),
        new CatalogEntryDto("901236", "Urocultivo con antibiograma", "Laboratorio"),
        new CatalogEntryDto("871121", "Radiografía de tórax (PA o AP y lateral)", "Imagenología"),
        new CatalogEntryDto("873411", "Radiografía de columna lumbosacra", "Imagenología"),
        new CatalogEntryDto("881302", "Ecografía de abdomen total", "Imagenología"),
        new CatalogEntryDto("881202", "Ecocardiograma transtorácico", "Cardiología"),
        new CatalogEntryDto("895100", "Electrocardiograma de ritmo o de superficie", "Cardiología"),
        new CatalogEntryDto("879111", "Resonancia magnética cerebral simple", "Imagenología"),
        new CatalogEntryDto("997310", "Profilaxis dental y remoción de placa bacteriana", "Odontología")
    );

    public List<CatalogEntryDto> searchIcd10(String query) {
        return filterCatalog(ICD10_CATALOG, query);
    }

    public List<CatalogEntryDto> searchCups(String query) {
        return filterCatalog(CUPS_CATALOG, query);
    }

    private List<CatalogEntryDto> filterCatalog(List<CatalogEntryDto> source, String query) {
        if (query == null || query.isBlank()) {
            return source;
        }
        String normalizedQuery = normalize(query);
        return source.stream()
            .filter(entry ->
                normalize(entry.code()).contains(normalizedQuery)
                    || normalize(entry.name()).contains(normalizedQuery)
                    || normalize(entry.category()).contains(normalizedQuery)
            )
            .toList();
    }

    private String normalize(String input) {
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD);
        return decomposed.replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).trim();
    }
}
