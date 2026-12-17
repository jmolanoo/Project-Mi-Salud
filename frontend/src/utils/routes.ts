import type { RoleName } from '../types/common';

export function getDashboardRouteForRole(role: RoleName): string {
  switch (role) {
    case 'ROLE_PATIENT':
      return '/patient/dashboard';
    case 'ROLE_MEDICAL_STAFF':
      return '/medical-staff/dashboard';
    case 'ROLE_SUPPORT_STAFF':
      return '/support-staff/dashboard';
    case 'ROLE_ADMIN':
      return '/admin/dashboard';
    default:
      return '/home';
  }
}
