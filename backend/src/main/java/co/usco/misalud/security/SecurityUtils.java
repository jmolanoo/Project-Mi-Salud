package co.usco.misalud.security;

import co.usco.misalud.domain.enums.RoleName;
import co.usco.misalud.exception.UnauthorizedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {
    }

    public static CustomUserDetails getCurrentPrincipal() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof CustomUserDetails principal)) {
            throw new UnauthorizedException("auth.unauthorized", "Authentication required");
        }
        return principal;
    }

    public static Long getCurrentUserId() {
        return getCurrentPrincipal().getUserId();
    }

    public static RoleName getCurrentUserRole() {
        return getCurrentPrincipal().getRole();
    }
}
