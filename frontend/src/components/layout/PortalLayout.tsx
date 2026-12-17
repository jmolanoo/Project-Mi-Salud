import { type ReactNode, useCallback, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getDashboardRouteForRole } from '../../utils/routes';
import { SessionTimeoutGuard } from '../common/SessionTimeoutGuard';
import { PortalSidebar } from './PortalSidebar';
import { PortalTopBar } from './PortalTopBar';

export function PortalLayout({ children }: { children: ReactNode }) {
  const { role } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('ms_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const homeRoute = role ? getDashboardRouteForRole(role) : '/home';
  const showBreadcrumb = location.pathname !== homeRoute;

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ms_sidebar_collapsed', String(next));
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleCloseMobile = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  return (
    <div className="portal-shell ms-app-shell">
      <a href="#main-content" className="visually-hidden-focusable btn btn-sm btn-primary m-2">
        {t('skipToContent')}
      </a>

      <PortalSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={handleCloseMobile}
      />

      <div className="ms-main-wrapper">
        <PortalTopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main id="main-content" tabIndex={-1} className="ms-main-content">
          {showBreadcrumb && (
            <nav aria-label="breadcrumb" className="container mb-2">
              <ol className="breadcrumb mb-0 small">
                <li className="breadcrumb-item">
                  <Link to={homeRoute} className="text-decoration-none text-success fw-semibold">
                    <i className="bi bi-house-door me-1" />
                    {t('home')}
                  </Link>
                </li>
                <li className="breadcrumb-item active" aria-current="page">
                  {document.title.replace('Mi Salud | ', '')}
                </li>
              </ol>
            </nav>
          )}
          {children}
        </main>
      </div>

      <SessionTimeoutGuard />
    </div>
  );
}
