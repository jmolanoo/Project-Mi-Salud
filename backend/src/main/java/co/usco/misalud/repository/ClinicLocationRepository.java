package co.usco.misalud.repository;

import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.enums.AppointmentPlace;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClinicLocationRepository extends JpaRepository<ClinicLocation, Long> {

    List<ClinicLocation> findByActiveTrueOrderByNameAsc();

    Optional<ClinicLocation> findByCode(String code);

    Optional<ClinicLocation> findFirstByPlaceTypeAndActiveTrueOrderByIdAsc(AppointmentPlace placeType);
}
