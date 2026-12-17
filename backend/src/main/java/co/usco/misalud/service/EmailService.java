package co.usco.misalud.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    public boolean isSmtpConfigured() {
        return mailUsername != null && !mailUsername.isBlank();
    }

    public void sendVerificationCode(String toEmail, String verificationCode) {
        if (!isSmtpConfigured()) {
            log.info("SMTP is not configured. Verification code for {} is {}", toEmail, verificationCode);
            return;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setTo(toEmail);
            message.setSubject("Mi Salud - Verification Code");
            message.setText("Su código de verificación es: " + verificationCode);
            mailSender.send(message);
        } catch (Exception ex) {
            log.warn("Failed to send verification email to {}: {}", toEmail, ex.getMessage());
        }
    }
}
