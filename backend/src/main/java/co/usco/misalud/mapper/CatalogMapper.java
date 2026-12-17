package co.usco.misalud.mapper;

import co.usco.misalud.domain.entity.ClinicLocation;
import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.entity.SpecialtyConfig;
import co.usco.misalud.domain.entity.WaitlistEntry;
import co.usco.misalud.dto.response.ClinicLocationDto;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.dto.response.SpecialtyConfigDto;
import co.usco.misalud.dto.response.WaitlistEntryDto;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CatalogMapper {

    private final UserMapper userMapper;

    public ClinicLocationDto toLocationDto(ClinicLocation location) {
        if (location == null) {
            return null;
        }
        return new ClinicLocationDto(
            location.getId(),
            location.getCode(),
            location.getName(),
            location.getAddress(),
            location.getCity(),
            location.getPhone(),
            location.getPlaceType(),
            location.isActive()
        );
    }

    public SpecialtyConfigDto toSpecialtyDto(SpecialtyConfig config) {
        if (config == null) {
            return null;
        }
        return new SpecialtyConfigDto(
            config.getId(),
            config.getCode(),
            config.getNameEs(),
            config.getNameEn(),
            config.getNamePt(),
            config.isRequiresOrder(),
            config.getSlotDurationMinutes(),
            config.isTelemedicineAllowed(),
            config.getDefaultPlace(),
            config.isActive()
        );
    }

    public ScheduleBlockDto toBlockDto(ScheduleBlock block, long affectedScheduledCount) {
        if (block == null) {
            return null;
        }
        return new ScheduleBlockDto(
            block.getId(),
            userMapper.toSummary(block.getDoctor()),
            block.getStartDate(),
            block.getEndDate(),
            block.getStartTime(),
            block.getEndTime(),
            block.getBlockType(),
            block.getReason(),
            block.getStatus(),
            userMapper.toSummary(block.getReviewedBy()),
            block.getReviewedAt(),
            block.getReviewNotes(),
            block.getCreatedAt(),
            affectedScheduledCount
        );
    }

    public WaitlistEntryDto toWaitlistDto(WaitlistEntry entry) {
        if (entry == null) {
            return null;
        }
        return new WaitlistEntryDto(
            entry.getId(),
            userMapper.toSummary(entry.getPatient()),
            entry.getSpecialty(),
            entry.getPreferredModality(),
            entry.getPreferredTimeOfDay(),
            entry.getNotes(),
            entry.getStatus(),
            entry.getNotifiedAppointmentId(),
            entry.getCreatedAt(),
            entry.getNotifiedAt()
        );
    }
}
