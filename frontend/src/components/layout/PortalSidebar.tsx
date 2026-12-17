import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import type { TranslationKey } from '../../i18n';
import type { RoleName } from '../../types/common';
import { getDashboardRouteForRole } from '../../utils/routes';

interface SidebarItem {
  to: string;
  labelKey: TranslationKey;
  icon: string;
}

const NAV_BY_ROLE: Record<RoleName, SidebarItem[]> = {
  ROLE_PATIENT: [
    { to: '/patient/dashboard', labelKey: 'home', icon: 'bi-grid-1x2-fill' },
    { to: '/patient/appointments', labelKey: 'appointments', icon: 'bi-calendar2-check' },
    { to: '/patient/authorizations', labelKey: 'authorizations', icon: 'bi-shield-check' },
    { to: '/patient/results', labelKey: 'results', icon: 'bi-file-earmark-medical' },
    { to: '/patient/history', labelKey: 'history', icon: 'bi-clipboard2-pulse' },
    { to: '/patient/medicines', labelKey: 'medicines', icon: 'bi-capsule' },
    { to: '/messages', labelKey: 'secureMessagingLink', icon: 'bi-chat-dots' },
  ],
  ROLE_MEDICAL_STAFF: [
    { to: '/medical-staff/dashboard', labelKey: 'home', icon: 'bi-grid-1x2-fill' },
    { to: '/medical-staff/day-appointments', labelKey: 'dayAppointments', icon: 'bi-calendar-day' },
    { to: '/medical-staff/all-appointments', labelKey: 'allAppointmentsBar', icon: 'bi-calendar3' },
    { to: '/medical-staff/patients', labelKey: 'myPatients', icon: 'bi-people' },
    { to: '/messages', labelKey: 'secureMessagingLink', icon: 'bi-chat-dots' },
  ],
  ROLE_SUPPORT_STAFF: [
    { to: '/support-staff/dashboard', labelKey: 'home', icon: 'bi-grid-1x2-fill' },
    { to: '/support-staff/reception', labelKey: 'receptionDesk', icon: 'bi-door-open' },
    { to: '/support-staff/patients', labelKey: 'allPatients', icon: 'bi-people' },
    { to: '/support-staff/authorizations', labelKey: 'ordersToAuthorize', icon: 'bi-shield-check' },
    { to: '/messages', labelKey: 'secureMessagingLink', icon: 'bi-chat-dots' },
  ],
  ROLE_ADMIN: [
    { to: '/admin/dashboard', labelKey: 'home', icon: 'bi-grid-1x2-fill' },
    { to: '/admin/support-staff', labelKey: 'supportStaff', icon: 'bi-person-badge' },
    { to: '/admin/medical-staff', labelKey: 'medicalStaff', icon: 'bi-heart-pulse' },
    { to: '/admin/register-staff', labelKey: 'registerStaff', icon: 'bi-person-plus' },
    { to: '/admin/requests', labelKey: 'requestsManagement', icon: 'bi-inbox' },
    { to: '/admin/catalogs', labelKey: 'catalogsManagement', icon: 'bi-sliders' },
    { to: '/admin/audit', labelKey: 'auditLogsLink', icon: 'bi-journal-text' },
  ],
};

interface PortalSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function PortalSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: PortalSidebarProps) {
  const { role } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  // Close mobile drawer automatically on route change
  useEffect(() => {
    onCloseMobile();
  }, [location.pathname, onCloseMobile]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  if (!role) return null;

  const items = NAV_BY_ROLE[role] ?? [];
  const homeRoute = getDashboardRouteForRole(role);

  return (
    <>
      {mobileOpen && (
        <div
          className="ms-sidebar-backdrop d-lg-none"
          aria-hidden="true"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`ms-sidebar${collapsed ? ' is-collapsed' : ''}${mobileOpen ? ' is-mobile-open' : ''}`}
        aria-label={t('menu')}
      >
        <div className="ms-sidebar-brand">
          <Link to={homeRoute} className="ms-sidebar-logo-link">
            <img
              src="/img/logo-2.png"
              alt="Mi Salud"
              width={!collapsed || mobileOpen ? 122 : 46}
              height={!collapsed || mobileOpen ? 54 : 30}
              style={{ objectFit: 'contain' }}
            />
          </Link>

          <button
            type="button"
            className="ms-sidebar-collapse-btn d-none d-lg-inline-flex"
            onClick={onToggleCollapse}
            aria-label={t('toggleSidebar')}
            title={t('toggleSidebar')}
          >
            <i className={`bi ${collapsed ? 'bi-chevron-right' : 'bi-chevron-left'}`} />
          </button>

          <button
            type="button"
            className="ms-sidebar-collapse-btn d-lg-none"
            onClick={onCloseMobile}
            aria-label={t('close')}
          >
            <i className="bi bi-x-lg" />
          </button>
        </div>

        <nav className="ms-sidebar-nav">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={collapsed && !mobileOpen ? t(item.labelKey) : undefined}
              className={({ isActive }) => `ms-sidebar-link${isActive ? ' active' : ''}`}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              {(!collapsed || mobileOpen) && <span className="text-truncate">{t(item.labelKey)}</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
