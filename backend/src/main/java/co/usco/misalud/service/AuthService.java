package co.usco.misalud.service;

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
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ConflictException;
import co.usco.misalud.exception.ResourceNotFoundException;
import co.usco.misalud.exception.UnauthorizedException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int OTP_EXPIRATION_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final UserMapper userMapper;
    private final EmailService emailService;

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), true);

        if (!user.isUserActive()) {
            throw new UnauthorizedException("auth.unregisteredUser", "User is not active");
        }
        if (user.getPassword() == null || !passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new UnauthorizedException("auth.passwordInvalid", "Invalid credentials");
        }

        RoleName primaryRole = userMapper.extractPrimaryRole(user);
        String token = jwtService.generateToken(user, primaryRole);
        UserProfileDto profile = userMapper.toProfile(user);
        return new AuthResponse(token, profile);
    }

    @Transactional
    public RegisterStartResponse startRegistration(RegisterStartRequest request) {
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);

        if (user.isUserActive()) {
            throw new ConflictException("auth.alreadyRegisteredUser", "User is already registered");
        }

        return issueVerificationCode(user, false);
    }

    @Transactional
    public RegisterStartResponse resendRegistrationCode(RegisterStartRequest request) {
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);
        if (user.isUserActive()) {
            throw new ConflictException("auth.alreadyRegisteredUser", "User is already registered");
        }
        return issueVerificationCode(user, true);
    }

    @Transactional
    public void validateCode(ValidateCodeRequest request) {
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);
        assertVerificationCodeMatches(user, request.getCode());
    }

    @Transactional
    public void completeRegistration(CompleteRegistrationRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BusinessRuleException("auth.passwordsDoNotMatch", "Passwords do not match");
        }

        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);
        if (user.isUserActive()) {
            throw new ConflictException("auth.alreadyRegisteredUser", "User is already registered");
        }
        assertVerificationCodeMatches(user, request.getCode());

        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setUserActive(true);
        clearVerificationState(user);
        userRepository.save(user);
    }

    @Transactional
    public RegisterStartResponse startForgotPassword(ForgotPasswordStartRequest request) {
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);
        if (!user.isUserActive()) {
            throw new BusinessRuleException("auth.unregisteredUser", "User is not active");
        }
        return issueVerificationCode(user, false);
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BusinessRuleException("auth.passwordsDoNotMatch", "Passwords do not match");
        }
        User user = findByDocumentOrThrow(request.getDocumentType(), request.getDocumentNumber(), false);
        if (!user.isUserActive()) {
            throw new BusinessRuleException("auth.unregisteredUser", "User is not active");
        }
        assertVerificationCodeMatches(user, request.getCode());

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        clearVerificationState(user);
        userRepository.save(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BusinessRuleException("auth.passwordsDoNotMatch", "Passwords do not match");
        }
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException("user.notFound", "User not found"));

        if (user.getPassword() == null || !passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BusinessRuleException("auth.currentPasswordInvalid", "Current password is invalid");
        }
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }

    private RegisterStartResponse issueVerificationCode(User user, boolean enforceCooldown) {
        LocalDateTime now = LocalDateTime.now();
        if (enforceCooldown && user.getLastVerificationSentAt() != null
            && user.getLastVerificationSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(now)) {
            throw new BusinessRuleException("auth.resendCooldown", "Please wait before requesting a new code");
        }

        String verificationCode = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        user.setVerificationCode(verificationCode);
        user.setVerificationCodeExpiresAt(now.plusMinutes(OTP_EXPIRATION_MINUTES));
        user.setVerificationAttempts(0);
        user.setLastVerificationSentAt(now);
        userRepository.save(user);

        emailService.sendVerificationCode(user.getEmail(), verificationCode);
        String devCode = emailService.isSmtpConfigured() ? null : verificationCode;
        return new RegisterStartResponse(maskEmail(user.getEmail()), devCode);
    }

    private User findByDocumentOrThrow(String documentType, String documentNumber, boolean asUnauthorized) {
        return userRepository
            .findByDocumentNumberAndDocumentTypeIgnoreCase(documentNumber.trim(), documentType.trim())
            .orElseThrow(() -> asUnauthorized
                ? new UnauthorizedException("auth.documentInvalid", "Invalid document")
                : new BusinessRuleException("auth.documentInvalid", "Invalid document"));
    }

    private void assertVerificationCodeMatches(User user, String code) {
        int attempts = user.getVerificationAttempts() != null ? user.getVerificationAttempts() : 0;
        if (attempts >= MAX_OTP_ATTEMPTS) {
            throw new BusinessRuleException("auth.tooManyAttempts", "Too many failed verification attempts");
        }
        if (user.getVerificationCodeExpiresAt() != null && user.getVerificationCodeExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BusinessRuleException("auth.codeExpired", "Verification code has expired");
        }
        String stored = user.getVerificationCode();
        if (stored == null || !stored.equals(code.trim())) {
            user.setVerificationAttempts(attempts + 1);
            userRepository.save(user);
            throw new BusinessRuleException("auth.verificationCodeInvalid", "Invalid verification code");
        }
    }

    private void clearVerificationState(User user) {
        user.setVerificationCode(null);
        user.setVerificationCodeExpiresAt(null);
        user.setVerificationAttempts(0);
    }

    public String maskEmail(String email) {
        if (email == null) {
            return "";
        }
        int atIndex = email.indexOf('@');
        if (atIndex <= 3) {
            return email;
        }
        String maskedPart = email.substring(3, atIndex).replaceAll(".", "*");
        return email.substring(0, 3) + maskedPart + email.substring(atIndex);
    }
}
