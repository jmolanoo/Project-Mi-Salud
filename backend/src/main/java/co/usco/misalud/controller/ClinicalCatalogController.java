package co.usco.misalud.controller;

import co.usco.misalud.dto.response.CatalogEntryDto;
import co.usco.misalud.service.ClinicalCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/clinical/catalog")
@RequiredArgsConstructor
public class ClinicalCatalogController {

    private final ClinicalCatalogService clinicalCatalogService;

    @GetMapping("/icd10")
    public ResponseEntity<List<CatalogEntryDto>> searchIcd10(@RequestParam(required = false) String q) {
        return ResponseEntity.ok(clinicalCatalogService.searchIcd10(q));
    }

    @GetMapping("/cups")
    public ResponseEntity<List<CatalogEntryDto>> searchCups(@RequestParam(required = false) String q) {
        return ResponseEntity.ok(clinicalCatalogService.searchCups(q));
    }
}
