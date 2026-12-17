package co.usco.misalud;

import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.entity.WaitlistEntry;
import co.usco.misalud.domain.enums.AppointmentModality;
import co.usco.misalud.domain.enums.MedicalSpecialty;
import co.usco.misalud.domain.enums.PreferredTimeOfDay;
import co.usco.misalud.domain.enums.WaitlistStatus;
import co.usco.misalud.dto.request.CreateWaitlistRequest;
import co.usco.misalud.dto.response.WaitlistEntryDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.mapper.CatalogMapper;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.repository.WaitlistEntryRepository;
import co.usco.misalud.service.NotificationService;
import co.usco.misalud.service.WaitlistService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WaitlistServiceTest {

    @Mock
    private WaitlistEntryRepository waitlistEntryRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private NotificationService notificationService;

    @Spy
    private CatalogMapper catalogMapper = new CatalogMapper(new UserMapper());

    @InjectMocks
    private WaitlistService waitlistService;

    @Test
    void joinWaitlist_duplicateActiveEntry_throwsBusinessRuleException() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(waitlistEntryRepository.existsByPatientIdAndSpecialtyAndStatusIn(any(), any(), any())).thenReturn(true);

        CreateWaitlistRequest req = new CreateWaitlistRequest(
            MedicalSpecialty.GENERAL,
            AppointmentModality.IN_PERSON,
            PreferredTimeOfDay.MORNING,
            "Cualquier sede"
        );

        assertThatThrownBy(() -> waitlistService.joinWaitlist(1L, req))
            .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void notifyNextWaitingPatient_marksOldestActiveAsNotified() {
        User patient = User.builder().id(2L).firstName("Carlos").lastName("Perez").build();
        WaitlistEntry entry = WaitlistEntry.builder()
            .id(77L)
            .patient(patient)
            .specialty(MedicalSpecialty.GENERAL)
            .preferredModality(AppointmentModality.IN_PERSON)
            .preferredTimeOfDay(PreferredTimeOfDay.ANY)
            .status(WaitlistStatus.ACTIVE)
            .createdAt(LocalDateTime.now().minusHours(2))
            .build();

        when(waitlistEntryRepository.findFirstBySpecialtyAndStatusOrderByCreatedAtAsc(MedicalSpecialty.GENERAL, WaitlistStatus.ACTIVE))
            .thenReturn(Optional.of(entry));

        waitlistService.notifyNextWaitingPatient(MedicalSpecialty.GENERAL, 999L);

        assertThat(entry.getStatus()).isEqualTo(WaitlistStatus.NOTIFIED);
        assertThat(entry.getNotifiedAppointmentId()).isEqualTo(999L);
        assertThat(entry.getNotifiedAt()).isNotNull();
        verify(waitlistEntryRepository).save(entry);
    }

    @Test
    void fulfillIfPresent_marksOpenEntriesAsFulfilled() {
        User patient = User.builder().id(1L).firstName("Jairo").lastName("Molano").build();
        WaitlistEntry active = WaitlistEntry.builder()
            .id(5L)
            .patient(patient)
            .specialty(MedicalSpecialty.DENTISTRY)
            .status(WaitlistStatus.NOTIFIED)
            .build();

        when(waitlistEntryRepository.findByPatientIdAndSpecialtyAndStatusIn(any(), any(), any()))
            .thenReturn(List.of(active));

        waitlistService.fulfillIfPresent(1L, MedicalSpecialty.DENTISTRY);

        assertThat(active.getStatus()).isEqualTo(WaitlistStatus.FULFILLED);
        verify(waitlistEntryRepository).saveAll(List.of(active));
    }
}
