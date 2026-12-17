import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { TOKEN_STORAGE_KEY } from '../../services/apiClient';
import { authService } from '../../services/authService';

const IDLE_WARNING_MS = 13 * 60 * 1000;
const COUNTDOWN_SECONDS = 120;

export function SessionTimeoutGuard() {
  const { isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const lastActivityRef = useRef<number>(Date.now());
  const refreshingRef = useRef<boolean>(false);

  const resetActivity = useCallback(() => {
    if (!showWarning) {
      lastActivityRef.current = Date.now();
    }
  }, [showWarning]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const events: Array<keyof WindowEventMap> = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetActivity, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetActivity));
    };
  }, [isAuthenticated, resetActivity]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      if (!showWarning && elapsed >= IDLE_WARNING_MS) {
        setSecondsLeft(COUNTDOWN_SECONDS);
        setShowWarning(true);
      } else if (showWarning) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setShowWarning(false);
            logout();
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isAuthenticated, showWarning, logout]);

  const handleKeepActive = async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    try {
      const res = await authService.refresh();
      if (res.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
      }
    } catch {
      // session activity still extended locally if cookie absent in dev tests
    } finally {
      lastActivityRef.current = Date.now();
      setShowWarning(false);
      refreshingRef.current = false;
    }
  };

  if (!isAuthenticated || !showWarning) {
    return null;
  }

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 2000 }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title d-flex align-items-center gap-2">
              <i className="bi bi-exclamation-triangle-fill text-danger" />
              {t('sessionWarningTitle')}
            </h5>
          </div>
          <div className="modal-body text-center">
            <p className="mb-2">{t('sessionWarningBody')}</p>
            <div className="display-6 fw-bold text-danger">{secondsLeft}s</div>
          </div>
          <div className="modal-footer justify-content-between">
            <button type="button" className="btn btn-outline-danger" onClick={logout}>
              {t('logout')}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleKeepActive()}
            >
              {t('keepSessionActive')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
