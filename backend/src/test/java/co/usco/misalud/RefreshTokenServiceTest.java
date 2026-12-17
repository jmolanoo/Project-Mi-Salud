package co.usco.misalud;

import co.usco.misalud.domain.entity.RefreshToken;
import co.usco.misalud.domain.entity.Role;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.exception.UnauthorizedException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.RefreshTokenRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.security.JwtService;
import co.usco.misalud.service.RefreshTokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private JwtService jwtService;
    @Spy
    private UserMapper userMapper = new UserMapper();

    @InjectMocks
    private RefreshTokenService refreshTokenService;

    @Test
    void rotate_validToken_revokesOldAndIssuesNew_revokedRejected() {
        User user = User.builder()
            .id(1L).firstName("Jairo").lastName("Molano")
            .documentType("cc").documentNumber("0000").userActive(true)
            .roles(Set.of(Role.builder().roleName(RoleName.ROLE_PATIENT).build()))
            .build();

        when(refreshTokenRepository.save(any(RefreshToken.class))).thenAnswer(inv -> inv.getArgument(0));
        String raw = refreshTokenService.issueForUser(user, "JUnit");
        assertThat(raw).isNotBlank();

        ArgumentCaptor<RefreshToken> captor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository).save(captor.capture());
        RefreshToken stored = captor.getValue();
        stored.setExpiresAt(LocalDateTime.now().plusDays(1));

        when(refreshTokenRepository.findByTokenHash(stored.getTokenHash())).thenReturn(Optional.of(stored));
        when(jwtService.generateToken(user, RoleName.ROLE_PATIENT)).thenReturn("new.jwt.token");

        RefreshTokenService.RotationResult rotated = refreshTokenService.rotate(raw, "JUnit");
        assertThat(rotated.authResponse().token()).isEqualTo("new.jwt.token");
        assertThat(rotated.newRawToken()).isNotEqualTo(raw);
        assertThat(stored.isRevoked()).isTrue();

        assertThatThrownBy(() -> refreshTokenService.rotate(raw, "JUnit"))
            .isInstanceOf(UnauthorizedException.class);
    }
}
