package co.usco.misalud.service;

import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.dto.request.SaveClinicLocationRequest;
import co.usco.misalud.dto.request.UpdateSpecialtyConfigRequest;
import co.usco.misalud.dto.response.ClinicLocationDto;
import co.usco.misalud.dto.response.SpecialtyConfigDto;
import co.usco.misalud.exception.ConflictException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.repository.ClinicLocationRepository;
import co.usco.misalud.repository.SpecialtyConfigRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class CatalogConfigService {

    private final ClinicLocationRepository clinicLocationRepository;
    private final SpecialtyConfigRepository specialtyConfigRepository;
    private final CatalogMapper catalogMapper;

    @Transactional(readOnly = true)
    public List<ClinicLocationDto> getActiveLocations() {
        return clinicLocationRepository.findByActiveTrueOrderByNameAsc()
            .stream()
            .map(catalogMapper::toLocationDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ClinicLocationDto> getAllLocations() {
        return clinicLocationRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))
            .stream()
            .map(catalogMapper::toLocationDto)
            .toList();
    }

    @Transactional
    public ClinicLocationDto createLocation(SaveClinicLocationRequest request) {
        String code = request.getCode().trim().toUpperCase();
        if (clinicLocationRepository.findByCode(code).isPresent()) {
            throw new ConflictException("catalog.locationCodeExists", "Clinic location code already exists");
        }
        ClinicLocation loc = ClinicLocation.builder()
            .code(code)
            .name(request.getName().trim())
            .address(request.getAddress().trim())
            .city(request.getCity().trim())
            .phone(request.getPhone().trim())
            .placeType(request.getPlaceType())
            .active(request.getActive() == null || request.getActive())
            .build();
        return catalogMapper.toLocationDto(clinicLocationRepository.save(loc));
    }

    @Transactional
    public ClinicLocationDto updateLocation(Long id, SaveClinicLocationRequest request) {
        ClinicLocation loc = clinicLocationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("catalog.locationNotFound", "Clinic location not found"));
        String code = request.getCode().trim().toUpperCase();
        clinicLocationRepository.findByCode(code)
            .filter(existing -> !existing.getId().equals(id))
            .ifPresent(existing -> {
                throw new ConflictException("catalog.locationCodeExists", "Clinic location code already exists");
            });

        loc.setCode(code);
        loc.setName(request.getName().trim());
        loc.setAddress(request.getAddress().trim());
        loc.setCity(request.getCity().trim());
        loc.setPhone(request.getPhone().trim());
        loc.setPlaceType(request.getPlaceType());
        if (request.getActive() != null) {
            loc.setActive(request.getActive());
        }
        return catalogMapper.toLocationDto(clinicLocationRepository.save(loc));
    }

    @Transactional
    public ClinicLocationDto toggleLocationActive(Long id, boolean active) {
        ClinicLocation loc = clinicLocationRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("catalog.locationNotFound", "Clinic location not found"));
        loc.setActive(active);
        return catalogMapper.toLocationDto(clinicLocationRepository.save(loc));
    }

    @Transactional(readOnly = true)
    public List<SpecialtyConfigDto> getActiveSpecialties() {
        return specialtyConfigRepository.findByActiveTrueOrderByIdAsc()
            .stream()
            .map(catalogMapper::toSpecialtyDto)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<SpecialtyConfigDto> getAllSpecialties() {
        return specialtyConfigRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
            .stream()
            .map(catalogMapper::toSpecialtyDto)
            .toList();
    }

    @Transactional
    public SpecialtyConfigDto updateSpecialty(Long id, UpdateSpecialtyConfigRequest request) {
        SpecialtyConfig spec = specialtyConfigRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("catalog.specialtyNotFound", "Specialty not found"));
        spec.setNameEs(request.getNameEs().trim());
        spec.setNameEn(request.getNameEn().trim());
        spec.setNamePt(request.getNamePt().trim());
        spec.setRequiresOrder(request.isRequiresOrder());
        spec.setSlotDurationMinutes(request.getSlotDurationMinutes());
        spec.setTelemedicineAllowed(request.isTelemedicineAllowed());
        spec.setDefaultPlace(request.getDefaultPlace());
        spec.setActive(request.isActive());
        return catalogMapper.toSpecialtyDto(specialtyConfigRepository.save(spec));
    }

    @Transactional(readOnly = true)
    public Optional<SpecialtyConfig> getSpecialtyConfig(MedicalSpecialty code) {
        return specialtyConfigRepository.findByCode(code);
    }
}
