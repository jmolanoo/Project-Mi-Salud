package co.usco.misalud;

import co.usco.misalud.domain.entity.Role;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.request.ChangePasswordRequest;
import co.usco.misalud.dto.request.CompleteRegistrationRequest;
import co.usco.misalud.dto.request.ForgotPasswordStartRequest;
import co.usco.misalud.dto.request.LoginRequest;
import co.usco.misalud.dto.request.RegisterStartRequest;
import co.usco.misalud.dto.request.ResetPasswordRequest;
import co.usco.misalud.dto.request.ValidateCodeRequest;
import co.usco.misalud.dto.response.AuthResponse;
import co.usco.misalud.dto.response.RegisterStartResponse;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.UnauthorizedException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.security.JwtService;
import co.usco.misalud.service.AuthService;
import co.usco.misalud.service.EmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private EmailService emailService;
    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    @Spy
    private UserMapper userMapper = new UserMapper();

    @InjectMocks
    private AuthService authService;

    @Test
    void login_validCredentials_returnsTokenAndProfile() {
        User user = User.builder()
            .id(1L)
            .firstName("Jairo")
            .lastName("Molano")
            .documentType("cc")
            .documentNumber("0000")
            .password(passwordEncoder.encode("1234"))
            .userActive(true)
            .roles(Set.of(Role.builder().id(1L).roleName(RoleName.ROLE_PATIENT).build()))
            .build();

        when(userRepository.findByDocumentNumberAndDocumentTypeIgnoreCase("0000", "cc"))
            .thenReturn(Optional.of(user));
        when(jwtService.generateToken(user, RoleName.ROLE_PATIENT)).thenReturn("jwt-token");

        AuthResponse response = authService.login(new LoginRequest("cc", "0000", "1234"));

        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.user().role()).isEqualTo(RoleName.ROLE_PATIENT);
        assertThat(response.user().documentNumber()).isEqualTo("0000");
    }

    @Test
    void login_inactiveUser_throwsUnauthorized() {
        User user = User.builder()
            .documentType("cc")
            .documentNumber("1111")
            .userActive(false)
            .build();

        when(userRepository.findByDocumentNumberAndDocumentTypeIgnoreCase("1111", "cc"))
            .thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(new LoginRequest("cc", "1111", "1234")))
            .isInstanceOf(UnauthorizedException.class)
            .hasMessage("User is not active");
    }

    @Test
    void startRegistration_generatesCodeWithExpirationAndMasksEmail() {
        User user = User.builder()
            .documentType("cc")
            .documentNumber("1111")
            .email("sofia.torres@example.com")
            .userActive(false)
            .build();

        when(userRepository.findByDocumentNumberAndDocumentTypeIgnoreCase("1111", "cc"))
            .thenReturn(Optional.of(user));
        when(emailService.isSmtpConfigured()).thenReturn(false);

        RegisterStartResponse response = authService.startRegistration(new RegisterStartRequest("cc", "1111"));

        assertThat(response.maskedEmail()).isEqualTo("sof*********@example.com");
        assertThat(response.devCode()).hasSize(6);
        assertThat(user.getVerificationCodeExpiresAt()).isAfter(LocalDateTime.now());
        verify(userRepository).save(any(User.class));
    }

    @Test
    void validateCode_expiredOrTooManyAttempts_throwsBusinessRule() {
        User expiredUser = User.builder()
            .documentType("cc")
            .documentNumber("1111")
            .verificationCode("123456")
            .verificationCodeExpiresAt(LocalDateTime.now().minusMinutes(1))
            .verificationAttempts(0)
            .build();

        when(userRepository.findByDocumentNumberAndDocumentTypeIgnoreCase("1111", "cc"))
            .thenReturn(Optional.of(expiredUser));

        assertThatThrownBy(() -> authService.validateCode(new ValidateCodeRequest("cc", "1111", "123456")))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("auth.codeExpired");

        expiredUser.setVerificationCodeExpiresAt(LocalDateTime.now().plusMinutes(5));
        expiredUser.setVerificationAttempts(5);

        assertThatThrownBy(() -> authService.validateCode(new ValidateCodeRequest("cc", "1111", "123456")))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("auth.tooManyAttempts");
    }

    @Test
    void forgotAndResetPassword_activeUser_updatesPassword() {
        User user = User.builder()
            .id(1L)
            .documentType("cc")
            .documentNumber("0000")
            .email("jairo@example.com")
            .password(passwordEncoder.encode("1234"))
            .userActive(true)
            .build();

        when(userRepository.findByDocumentNumberAndDocumentTypeIgnoreCase("0000", "cc"))
            .thenReturn(Optional.of(user));
        when(emailService.isSmtpConfigured()).thenReturn(false);

        RegisterStartResponse start = authService.startForgotPassword(new ForgotPasswordStartRequest("cc", "0000"));
        assertThat(start.devCode()).isNotBlank();

        authService.resetPassword(new ResetPasswordRequest("cc", "0000", start.devCode(), "abcd", "abcd"));
        assertThat(passwordEncoder.matches("abcd", user.getPassword())).isTrue();
    }

    @Test
    void changePassword_wrongCurrentPassword_throwsBusinessRule() {
        User user = User.builder()
            .id(1L)
            .password(passwordEncoder.encode("1234"))
            .build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.changePassword(1L, new ChangePasswordRequest("wrong", "abcd", "abcd")))
            .isInstanceOf(BusinessRuleException.class)
            .extracting("code")
            .isEqualTo("auth.currentPasswordInvalid");
    }

    @Test
    void completeRegistration_passwordMismatch_throwsBusinessRuleException() {
        assertThatThrownBy(() -> authService.completeRegistration(
            new CompleteRegistrationRequest("cc", "1111", "123456", "abcd", "efgh")
        )).isInstanceOf(BusinessRuleException.class);
    }
}
