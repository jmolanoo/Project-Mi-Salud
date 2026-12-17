package co.usco.misalud;

import co.usco.misalud.domain.entity.Appointment;
import co.usco.misalud.domain.entity.ScheduleBlock;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.AppointmentPlace;
import co.usco.misalud.domain.enums.AppointmentStatus;
import co.usco.misalud.domain.enums.ScheduleBlockStatus;
import co.usco.misalud.domain.enums.ScheduleBlockType;
import co.usco.misalud.dto.request.CreateScheduleBlockRequest;
import co.usco.misalud.dto.request.ReviewScheduleBlockRequest;
import co.usco.misalud.dto.response.ScheduleBlockDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.AppointmentRepository;
import co.usco.misalud.repository.ScheduleBlockRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.service.NotificationService;
import co.usco.misalud.service.ScheduleBlockService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ScheduleBlockServiceTest {

    @Mock
    private ScheduleBlockRepository scheduleBlockRepository;
    @Mock
    private AppointmentRepository appointmentRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationService notificationService;

    @Spy
    private CatalogMapper catalogMapper = new CatalogMapper(new UserMapper());

    @InjectMocks
    private ScheduleBlockService scheduleBlockService;

    @Test
    void requestBlock_endDateBeforeStartDate_throwsBusinessRuleException() {
        User doctor = User.builder().id(5L).firstName("Jorge").lastName("Ramirez").build();
        when(userRepository.findById(5L)).thenReturn(Optional.of(doctor));

        CreateScheduleBlockRequest req = new CreateScheduleBlockRequest(
            LocalDate.now().plusDays(5),
            LocalDate.now().plusDays(2),
            null,
            null,
            ScheduleBlockType.VACATION,
            "Vacaciones"
        );

        assertThatThrownBy(() -> scheduleBlockService.requestBlock(5L, req))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void approveBlock_blocksMatchingAvailableSlots() {
        User doctor = User.builder().id(5L).firstName("Jorge").lastName("Ramirez").build();
        User admin = User.builder().id(9L).firstName("Luis").lastName("Martinez").build();
        LocalDate targetDate = LocalDate.now().plusDays(3);

        ScheduleBlock pending = ScheduleBlock.builder()
            .id(11L)
            .doctor(doctor)
            .startDate(targetDate)
            .endDate(targetDate)
            .startTime(LocalTime.of(8, 0))
            .endTime(LocalTime.of(10, 0))
            .blockType(ScheduleBlockType.CONFERENCE)
            .reason("Simposio medico")
            .status(ScheduleBlockStatus.PENDING)
            .createdAt(LocalDateTime.now())
            .build();

        Appointment slotInBlock = Appointment.builder()
            .id(101L)
            .doctor(doctor)
            .date(targetDate)
            .time(LocalTime.of(8, 20))
            .place(AppointmentPlace.CLINIC_CENTER)
            .status(AppointmentStatus.AVAILABLE)
            .build();

        Appointment slotOutsideBlock = Appointment.builder()
            .id(102L)
            .doctor(doctor)
            .date(targetDate)
            .time(LocalTime.of(10, 20))
            .place(AppointmentPlace.CLINIC_CENTER)
            .status(AppointmentStatus.AVAILABLE)
            .build();

        when(scheduleBlockRepository.findById(11L)).thenReturn(Optional.of(pending));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));
        when(scheduleBlockRepository.save(any(ScheduleBlock.class))).thenAnswer(inv -> inv.getArgument(0));
        when(appointmentRepository.findByDoctorIdAndDateBetweenAndStatusIn(any(), any(), any(), anyList(), any()))
            .thenReturn(List.of(slotInBlock, slotOutsideBlock));

        ScheduleBlockDto dto = scheduleBlockService.approveBlock(9L, 11L, new ReviewScheduleBlockRequest("Aprobado"));

        assertThat(dto.status()).isEqualTo(ScheduleBlockStatus.APPROVED);
        assertThat(slotInBlock.getStatus()).isEqualTo(AppointmentStatus.BLOCKED);
        assertThat(slotOutsideBlock.getStatus()).isEqualTo(AppointmentStatus.AVAILABLE);
    }

    @Test
    void rejectBlock_keepsSlotsUntouched() {
        User doctor = User.builder().id(5L).firstName("Jorge").lastName("Ramirez").build();
        User admin = User.builder().id(9L).firstName("Luis").lastName("Martinez").build();
        LocalDate targetDate = LocalDate.now().plusDays(3);

        ScheduleBlock pending = ScheduleBlock.builder()
            .id(12L)
            .doctor(doctor)
            .startDate(targetDate)
            .endDate(targetDate)
            .blockType(ScheduleBlockType.PERSONAL)
            .reason("Permiso personal")
            .status(ScheduleBlockStatus.PENDING)
            .createdAt(LocalDateTime.now())
            .build();

        when(scheduleBlockRepository.findById(12L)).thenReturn(Optional.of(pending));
        when(userRepository.findById(9L)).thenReturn(Optional.of(admin));
        when(scheduleBlockRepository.save(any(ScheduleBlock.class))).thenAnswer(inv -> inv.getArgument(0));
        when(appointmentRepository.findByDoctorIdAndDateBetweenAndStatusIn(any(), any(), any(), anyList(), any()))
            .thenReturn(List.of());

        ScheduleBlockDto dto = scheduleBlockService.rejectBlock(9L, 12L, new ReviewScheduleBlockRequest("Agenda llena"));

        assertThat(dto.status()).isEqualTo(ScheduleBlockStatus.REJECTED);
        verify(appointmentRepository, never()).saveAll(anyList());
    }
}
