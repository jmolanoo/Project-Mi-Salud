package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.dto.response.AppointmentDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AppointmentMapper {

    private final UserMapper userMapper;
    private final CatalogMapper catalogMapper;

    public AppointmentDto toDto(Appointment appointment) {
        if (appointment == null) {
            return null;
        }
        return new AppointmentDto(
            appointment.getId(),
            appointment.getDate(),
            appointment.getTime(),
            appointment.getPlace(),
            appointment.getStatus(),
            appointment.getDoctor() != null ? appointment.getDoctor().getMedicalSpecialty() : null,
            userMapper.toSummary(appointment.getDoctor()),
            userMapper.toSummary(appointment.getPatient()),
            appointment.getOrder() != null ? appointment.getOrder().getId() : null,
            appointment.getModality() != null ? appointment.getModality() : AppointmentModality.IN_PERSON,
            catalogMapper.toLocationDto(appointment.getClinicLocation()),
            appointment.getCheckedInAt(),
            appointment.getStartedAt()
        );
    }
}
