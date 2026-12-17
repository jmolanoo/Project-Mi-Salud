package co.usco.misalud;

import co.usco.misalud.service.DataInitializerService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class MiSaludApplication {

    public static void main(String[] args) {
        SpringApplication.run(MiSaludApplication.class, args);
    }

    @Bean
    CommandLineRunner initializeDatabase(DataInitializerService dataInitializerService) {
        return args -> dataInitializerService.initializeData();
    }
}
