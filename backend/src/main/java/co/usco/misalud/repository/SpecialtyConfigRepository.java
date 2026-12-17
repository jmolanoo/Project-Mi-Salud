package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SpecialtyConfigRepository extends JpaRepository<SpecialtyConfig, Long> {

    List<SpecialtyConfig> findByActiveTrueOrderByIdAsc();

    Optional<SpecialtyConfig> findByCode(MedicalSpecialty code);
}
