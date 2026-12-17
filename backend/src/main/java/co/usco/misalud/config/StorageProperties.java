package co.usco.misalud.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Getter
@Setter
@Configuration
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {
    private String documentsDir = "documents";
    private String profilePicturesDir = "profile-pictures";
    private String seedDir = "seed-data";
}
