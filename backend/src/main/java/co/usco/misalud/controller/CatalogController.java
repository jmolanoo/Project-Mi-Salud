package co.usco.misalud.controller;

import co.usco.misalud.dto.response.ClinicLocationDto;
import co.usco.misalud.dto.response.SpecialtyConfigDto;
import co.usco.misalud.service.CatalogConfigService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/catalog")
@RequiredArgsConstructor
public class CatalogController {

    private final CatalogConfigService catalogConfigService;

    @GetMapping("/locations")
    public ResponseEntity<List<ClinicLocationDto>> getActiveLocations() {
        return ResponseEntity.ok(catalogConfigService.getActiveLocations());
    }

    @GetMapping("/specialties")
    public ResponseEntity<List<SpecialtyConfigDto>> getActiveSpecialties() {
        return ResponseEntity.ok(catalogConfigService.getActiveSpecialties());
    }
}
