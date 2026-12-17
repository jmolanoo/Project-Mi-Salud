package co.usco.misalud.controller;

import co.usco.misalud.dto.request.ChangePasswordRequest;
import co.usco.misalud.dto.request.UpdatePatientRequest;
import co.usco.misalud.dto.response.UserProfileDto;
import co.usco.misalud.security.SecurityUtils;
import co.usco.misalud.service.AuthService;
import co.usco.misalud.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/profile")
@RequiredArgsConstructor
public class ProfileController {

    private final UserService userService;
    private final AuthService authService;

    @GetMapping
    public ResponseEntity<UserProfileDto> getProfile() {
        return ResponseEntity.ok(userService.getProfile(SecurityUtils.getCurrentUserId()));
    }

    @PutMapping
    public ResponseEntity<UserProfileDto> updateProfile(@Valid @RequestBody UpdatePatientRequest request) {
        return ResponseEntity.ok(userService.updatePatientContactInfo(SecurityUtils.getCurrentUserId(), request));
    }

    @PutMapping("/password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(SecurityUtils.getCurrentUserId(), request);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/picture")
    public ResponseEntity<UserProfileDto> updateProfilePicture(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(userService.updateProfilePicture(SecurityUtils.getCurrentUserId(), file));
    }
}
