package co.usco.misalud.controller;

import co.usco.misalud.dto.request.CompleteRegistrationRequest;
import co.usco.misalud.dto.request.ForgotPasswordStartRequest;
import co.usco.misalud.dto.request.LoginRequest;
import co.usco.misalud.dto.request.RegisterStartRequest;
import co.usco.misalud.dto.request.ResetPasswordRequest;
import co.usco.misalud.dto.request.ValidateCodeRequest;
import co.usco.misalud.dto.response.AuthResponse;
import co.usco.misalud.dto.response.RegisterStartResponse;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AuthService;
import co.usco.misalud.service.RefreshTokenService;
import co.usco.misalud.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    public static final String REFRESH_COOKIE_NAME = "mi_salud_refresh";

    private final AuthService authService;
    private final UserService userService;
    private final RefreshTokenService refreshTokenService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpRequest
    ) {
        AuthResponse response = authService.login(request);
        String rawRefresh = refreshTokenService.issueForUserId(
            response.user().id(),
            httpRequest.getHeader("User-Agent")
        );
        ResponseCookie cookie = buildRefreshCookie(rawRefresh, Duration.ofDays(7));
        return ResponseEntity.ok()
            .header(HttpHeaders.SET_COOKIE, cookie.toString())
            .body(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
        @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshCookie,
        HttpServletRequest httpRequest
    ) {
        RefreshTokenService.RotationResult result = refreshTokenService.rotate(
            refreshCookie,
            httpRequest.getHeader("User-Agent")
        );
        ResponseCookie cookie = buildRefreshCookie(result.newRawToken(), Duration.ofDays(7));
        return ResponseEntity.ok()
            .header(HttpHeaders.SET_COOKIE, cookie.toString())
            .body(result.authResponse());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
        @CookieValue(name = REFRESH_COOKIE_NAME, required = false) String refreshCookie
    ) {
        refreshTokenService.revoke(refreshCookie);
        ResponseCookie clearCookie = buildRefreshCookie("", Duration.ZERO);
        return ResponseEntity.noContent()
            .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
            .build();
    }

    private ResponseCookie buildRefreshCookie(String value, Duration maxAge) {
        return ResponseCookie.from(REFRESH_COOKIE_NAME, value)
            .httpOnly(true)
            .sameSite("Lax")
            .path("/api/v1/auth")
            .maxAge(maxAge)
            .build();
    }

    @PostMapping("/register/start")
    public ResponseEntity<RegisterStartResponse> startRegistration(@Valid @RequestBody RegisterStartRequest request) {
        return ResponseEntity.ok(authService.startRegistration(request));
    }

    @PostMapping("/register/validate-code")
    public ResponseEntity<Void> validateCode(@Valid @RequestBody ValidateCodeRequest request) {
        authService.validateCode(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register/complete")
    public ResponseEntity<Void> completeRegistration(@Valid @RequestBody CompleteRegistrationRequest request) {
        authService.completeRegistration(request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/register/resend")
    public ResponseEntity<RegisterStartResponse> resendRegistrationCode(@Valid @RequestBody RegisterStartRequest request) {
        return ResponseEntity.ok(authService.resendRegistrationCode(request));
    }

    @PostMapping("/forgot-password/start")
    public ResponseEntity<RegisterStartResponse> startForgotPassword(@Valid @RequestBody ForgotPasswordStartRequest request) {
        return ResponseEntity.ok(authService.startForgotPassword(request));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDto> me() {
        return ResponseEntity.ok(userService.getProfile(SecurityUtils.getCurrentUserId()));
    }
}
