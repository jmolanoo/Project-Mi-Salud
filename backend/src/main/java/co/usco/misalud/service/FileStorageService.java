package co.usco.misalud.service;

import co.usco.misalud.config.StorageProperties;
import co.usco.misalud.domain.entity.User;
import co.usco.misalud.exception.BusinessRuleException;
import co.usco.misalud.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;

@Slf4j
@Service
@RequiredArgsConstructor
public class FileStorageService {

    private static final Set<String> ALLOWED_DOCUMENT_EXTENSIONS = Set.of("pdf", "png", "jpg", "jpeg");
    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp");

    private final StorageProperties storageProperties;

    private Path documentsBaseDir;
    private Path profilePicturesBaseDir;

    @PostConstruct
    public void init() {
        try {
            documentsBaseDir = Paths.get(storageProperties.getDocumentsDir()).toAbsolutePath().normalize();
            profilePicturesBaseDir = Paths.get(storageProperties.getProfilePicturesDir()).toAbsolutePath().normalize();
            Files.createDirectories(documentsBaseDir);
            Files.createDirectories(profilePicturesBaseDir);

            Path seedBase = Paths.get(storageProperties.getSeedDir()).toAbsolutePath().normalize();
            copySeedDirectory(seedBase.resolve("documents"), documentsBaseDir);
            copySeedDirectory(seedBase.resolve("profile-pictures"), profilePicturesBaseDir);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize storage directories", ex);
        }
    }

    private void copySeedDirectory(Path sourceDir, Path targetDir) throws IOException {
        if (!Files.exists(sourceDir) || !Files.isDirectory(sourceDir)) {
            return;
        }
        try (Stream<Path> files = Files.list(sourceDir)) {
            for (Path sourceFile : files.filter(Files::isRegularFile).toList()) {
                Path targetFile = targetDir.resolve(sourceFile.getFileName().toString());
                if (!Files.exists(targetFile)) {
                    Files.copy(sourceFile, targetFile, StandardCopyOption.REPLACE_EXISTING);
                    log.debug("Copied seed file {} to {}", sourceFile.getFileName(), targetDir);
                }
            }
        }
    }

    public StoredFile storeDocument(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("storage.emptyFile", "File must not be empty");
        }
        String originalName = sanitizeFilename(file.getOriginalFilename(), "document.pdf");
        String ext = extractExtension(originalName);
        if (!ALLOWED_DOCUMENT_EXTENSIONS.contains(ext)) {
            throw new BusinessRuleException("storage.invalidFileType", "Unsupported document format");
        }
        String uniqueName = System.currentTimeMillis() + "-" + UUID.randomUUID().toString().substring(0, 8) + "-" + originalName;
        Path target = documentsBaseDir.resolve(uniqueName).normalize();
        validateInsideBase(target, documentsBaseDir);

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(originalName, uniqueName);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store document", ex);
        }
    }

    public String storeProfilePicture(MultipartFile file, String currentPath) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("storage.emptyFile", "Profile picture must not be empty");
        }
        String originalName = sanitizeFilename(file.getOriginalFilename(), "avatar.png");
        String ext = extractExtension(originalName);
        if (!ALLOWED_IMAGE_EXTENSIONS.contains(ext)) {
            throw new BusinessRuleException("storage.invalidImageType", "Unsupported image format");
        }
        String uniqueName = UUID.randomUUID() + "." + ext;
        Path target = profilePicturesBaseDir.resolve(uniqueName).normalize();
        validateInsideBase(target, profilePicturesBaseDir);

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            deleteOldProfilePictureIfCustom(currentPath);
            return "/profile-pictures/" + uniqueName;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store profile picture", ex);
        }
    }

    private void deleteOldProfilePictureIfCustom(String currentPath) {
        if (currentPath == null || currentPath.equals(User.DEFAULT_PROFILE_PICTURE)) {
            return;
        }
        String fileName = currentPath.substring(currentPath.lastIndexOf('/') + 1);
        if (fileName.isBlank()) {
            return;
        }
        Path oldFile = profilePicturesBaseDir.resolve(fileName).normalize();
        if (oldFile.startsWith(profilePicturesBaseDir)) {
            try {
                Files.deleteIfExists(oldFile);
            } catch (IOException ex) {
                log.warn("Could not delete old profile picture {}: {}", oldFile, ex.getMessage());
            }
        }
    }

    public Resource loadDocumentAsResource(String storedPath) {
        String filename = Paths.get(storedPath).getFileName().toString();
        Path resolved = documentsBaseDir.resolve(filename).normalize();
        validateInsideBase(resolved, documentsBaseDir);

        if (!Files.exists(resolved) || !Files.isReadable(resolved)) {
            throw new ResourceNotFoundException("document.fileNotFound", "Document file not found");
        }
        try {
            return new UrlResource(resolved.toUri());
        } catch (MalformedURLException ex) {
            throw new ResourceNotFoundException("document.fileNotFound", "Document file not found");
        }
    }

    private String sanitizeFilename(String rawName, String fallback) {
        String cleaned = StringUtils.cleanPath(rawName != null ? rawName : fallback);
        int slashIdx = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'));
        if (slashIdx >= 0) {
            cleaned = cleaned.substring(slashIdx + 1);
        }
        cleaned = cleaned.replaceAll("[^a-zA-Z0-9._\\- ]", "_");
        return cleaned.isBlank() ? fallback : cleaned;
    }

    private String extractExtension(String filename) {
        int dotIndex = filename.lastIndexOf('.');
        if (dotIndex < 0 || dotIndex == filename.length() - 1) {
            return "";
        }
        return filename.substring(dotIndex + 1).toLowerCase();
    }

    private void validateInsideBase(Path target, Path baseDir) {
        if (!target.startsWith(baseDir)) {
            throw new BusinessRuleException("storage.invalidPath", "Invalid file path");
        }
    }

    public record StoredFile(String originalName, String storedName) {
    }
}
