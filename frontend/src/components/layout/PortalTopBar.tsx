import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { notificationService } from '../../services/notificationService';
import type { NotificationCenterResponse, NotificationDto } from '../../types/dashboard';
import { formatDateTime } from '../../utils/formatters';

interface PortalTopBarProps {
  onOpenMobileMenu: () => void;
}

export function PortalTopBar({ onOpenMobileMenu }: PortalTopBarProps) {
  const { user, role, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [notifCenter, setNotifCenter] = useState<NotificationCenterResponse | null>(null);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const data = await notificationService.getCenter();
      setNotifCenter(data);
    } catch {
      // ignore transient poll errors
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    void loadNotifications();
    const timer = window.setInterval(() => void loadNotifications(), 45000);
    return () => window.clearInterval(timer);
  }, [user, loadNotifications]);

  // Close notification popover on outside click
  useEffect(() => {
    if (!showNotifMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setShowNotifMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifMenu]);

  if (!user || !role) {
    return null;
  }

  const handleOpenNotification = async (notif: NotificationDto) => {
    if (!notif.read) {
      try {
        await notificationService.markRead(notif.id);
        await loadNotifications();
      } catch {
        // ignore
      }
    }
    setShowNotifMenu(false);
    if (notif.linkPath) {
      navigate(notif.linkPath);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      await loadNotifications();
    } catch {
      // ignore
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/auth/login');
  };

  const pageTitle = document.title.replace('Mi Salud | ', '') || t('home');
  const localeMap = { es: 'es-CO', en: 'en-US', pt: 'pt-BR' } as const;
  const formattedToday = new Intl.DateTimeFormat(localeMap[language] ?? 'es-CO', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <>
      <header className="ms-topbar" data-route={location.pathname}>
        <div className="d-flex align-items-center gap-2 gap-md-3 min-w-0">
          <button
            type="button"
            className="ms-topbar-pill-btn ms-topbar-icon-btn d-lg-none"
            onClick={onOpenMobileMenu}
            aria-label={t('openNavigationMenu')}
          >
            <i className="bi bi-list fs-5" />
          </button>

          <div className="min-w-0">
            <h2 className="ms-topbar-title text-truncate">{pageTitle}</h2>
          </div>

          <span className="ms-topbar-date-pill d-none d-md-inline-flex text-capitalize">
            <i className="bi bi-calendar3 text-success" />
            {formattedToday}
          </span>
        </div>

        <div className="d-flex align-items-center gap-2">
          {/* Language Switcher */}
          <div className="dropdown">
            <button
              type="button"
              className="ms-topbar-pill-btn dropdown-toggle"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <i className="bi bi-globe2 text-success" />
              <span className="d-none d-sm-inline">{language.toUpperCase()}</span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end">
              <li>
                <button type="button" className="dropdown-item" onClick={() => setLanguage('es')}>
                  Español
                </button>
              </li>
              <li>
                <button type="button" className="dropdown-item" onClick={() => setLanguage('en')}>
                  English
                </button>
              </li>
              <li>
                <button type="button" className="dropdown-item" onClick={() => setLanguage('pt')}>
                  Português
                </button>
              </li>
            </ul>
          </div>

          {/* Notifications Center */}
          <div className="position-relative" ref={notifContainerRef}>
            <button
              type="button"
              className="ms-topbar-pill-btn ms-topbar-icon-btn position-relative"
              aria-label={t('notificationsTitle')}
              aria-expanded={showNotifMenu}
              onClick={() => setShowNotifMenu((prev) => !prev)}
            >
              <i className="bi bi-bell" />
              {notifCenter && notifCenter.unreadCount > 0 && (
                <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger ms-pulse-badge">
                  {notifCenter.unreadCount > 9 ? '9+' : notifCenter.unreadCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div className="ms-notif-popover">
                <div className="d-flex justify-content-between align-items-center px-2 py-2 border-bottom mb-2">
                  <strong className="small">{t('notificationsTitle')}</strong>
                  {notifCenter && notifCenter.unreadCount > 0 && (
                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0 text-decoration-none text-success fw-semibold"
                      onClick={() => void handleMarkAllRead()}
                    >
                      {t('markAllAsRead')}
                    </button>
                  )}
                </div>

                {!notifCenter || notifCenter.notifications.length === 0 ? (
                  <div className="p-4 text-center text-muted small">
                    <i className="bi bi-bell-slash d-block fs-4 mb-1 opacity-50" />
                    {t('noNotifications')}
                  </div>
                ) : (
                  <div className="list-group list-group-flush">
                    {notifCenter.notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => void handleOpenNotification(n)}
                        className={`list-group-item list-group-item-action text-start ms-notif-item ${
                          !n.read ? 'is-unread fw-semibold' : ''
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-center gap-2">
                          <span className="small">{n.title}</span>
                          {!n.read && <span className="badge text-bg-success rounded-pill">●</span>}
                        </div>
                        <div className="small text-muted">{n.message}</div>
                        <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                          {formatDateTime(n.createdAt, language)}
                        </small>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Help button */}
          <button
            type="button"
            className="ms-topbar-pill-btn ms-topbar-icon-btn d-none d-sm-inline-flex"
            aria-label={t('help')}
            title={t('help')}
            onClick={() => setShowHelpModal(true)}
          >
            <i className="bi bi-question-circle" />
          </button>

          {/* User Avatar Menu */}
          <div className="dropdown">
            <button
              type="button"
              className="ms-topbar-pill-btn ms-avatar-trigger dropdown-toggle"
              id="navbarDropdown"
              data-bs-toggle="dropdown"
              aria-expanded="false"
            >
              <img
                src={user.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
                alt={user.firstName}
                className="ms-avatar-img"
              />
              <span className="d-none d-sm-inline text-truncate" style={{ maxWidth: 130 }}>
                {user.firstName}
              </span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end" aria-labelledby="navbarDropdown">
              <li className="px-3 py-2 border-bottom mb-1">
                <div className="fw-bold small">
                  {user.firstName} {user.lastName}
                </div>
              </li>
              <li>
                <Link className="dropdown-item d-flex align-items-center gap-2" to="/profile">
                  <i className="bi bi-person" />
                  {t('profile')}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center gap-2"
                  onClick={() => setShowHelpModal(true)}
                >
                  <i className="bi bi-life-preserver" />
                  {t('help')}
                </button>
              </li>
              <li>
                <hr className="dropdown-divider" />
              </li>
              <li>
                <button
                  type="button"
                  className="dropdown-item d-flex align-items-center gap-2 text-danger"
                  onClick={handleLogout}
                >
                  <i className="bi bi-box-arrow-right" />
                  {t('logout')}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </header>

      {showHelpModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(16, 28, 33, 0.55)', backdropFilter: 'blur(4px)' }}
          onClick={() => setShowHelpModal(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title d-flex align-items-center gap-2">
                  <i className="bi bi-headset text-success" />
                  {t('helpTitle')}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowHelpModal(false)}
                />
              </div>
              <div className="modal-body">
                <p className="text-muted">{t('helpDescription')}</p>
                <div className="p-3 rounded-3 bg-light border d-flex align-items-center gap-3">
                  <i className="bi bi-telephone-fill fs-4 text-success" />
                  <strong>{t('nationalLine')}</strong>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowHelpModal(false)}
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
