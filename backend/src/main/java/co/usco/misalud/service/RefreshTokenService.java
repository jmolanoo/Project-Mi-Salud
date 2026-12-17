package co.usco.misalud.service;

import co.usco.misalud.domain.entity.RefreshToken;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.dto.response.AuthResponse;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.exception.UnauthorizedException;
import co.usco.misalud.mapper.UserMapper;
import co.usco.misalud.repository.RefreshTokenRepository;
import co.usco.misalud.repository.UserRepository;
import co.usco.misalud.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int REFRESH_TTL_DAYS = 7;

    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final UserMapper userMapper;

    public record RotationResult(String newRawToken, AuthResponse authResponse) {
    }

    @Transactional
    public String issueForUserId(Long userId, String userAgent) {
        return issueForUser(userRepository.getReferenceById(userId), userAgent);
    }

    @Transactional
    public String issueForUser(User user, String userAgent) {
        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        RefreshToken entity = RefreshToken.builder()
            .tokenHash(sha256Hex(rawToken))
            .user(user)
            .expiresAt(LocalDateTime.now().plusDays(REFRESH_TTL_DAYS))
            .revoked(false)
            .createdAt(LocalDateTime.now())
            .userAgent(userAgent != null && userAgent.length() > 255 ? userAgent.substring(0, 255) : userAgent)
            .build();
        refreshTokenRepository.save(entity);
        return rawToken;
    }

    @Transactional
    public RotationResult rotate(String rawToken, String userAgent) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new UnauthorizedException("auth.refreshInvalid", "Refresh token is missing");
        }
        RefreshToken existing = refreshTokenRepository.findByTokenHash(sha256Hex(rawToken))
            .orElseThrow(() -> new UnauthorizedException("auth.refreshInvalid", "Refresh token not found"));

        if (existing.isRevoked() || !existing.getExpiresAt().isAfter(LocalDateTime.now())) {
            throw new UnauthorizedException("auth.refreshInvalid", "Refresh token is revoked or expired");
        }

        User user = existing.getUser();
        if (!user.isUserActive()) {
            throw new UnauthorizedException("auth.unregisteredUser", "User is not active");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        String nextRawToken = issueForUser(user, userAgent);
        RoleName primaryRole = userMapper.extractPrimaryRole(user);
        String accessJwt = jwtService.generateToken(user, primaryRole);
        UserProfileDto profile = userMapper.toProfile(user);
        return new RotationResult(nextRawToken, new AuthResponse(accessJwt, profile));
    }

    @Transactional
    public void revoke(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return;
        }
        refreshTokenRepository.findByTokenHash(sha256Hex(rawToken)).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
