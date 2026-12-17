import type { ReactNode } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { AuthNavbar } from './AuthNavbar';

export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="ms-auth-page">
      <AuthNavbar />
      <main className="ms-auth-main">
        <div className="ms-auth-split">
          <aside className="ms-auth-visual">
            <div>
              <div className="mb-3">
                <img
                  src="/img/logo-2.png"
                  alt="Mi Salud"
                  width={118}
                  height={66}
                  style={{ objectFit: 'contain' }}
                />
              </div>
              <span className="ms-welcome-kicker">
                <i className="bi bi-shield-lock-fill" />
                {t('secureHealthPlatform')}
              </span>
              <h2 className="text-white fw-bold mt-2 mb-2" style={{ fontSize: '1.65rem' }}>
                {t('portalTagline')}
              </h2>
            </div>

            <div className="text-center">
              <img
                src="/img/login-image.png"
                alt="Mi Salud"
                className="ms-auth-visual-img img-fluid"
              />
            </div>
          </aside>

          <section className="ms-auth-form-panel">
            <div className="auth-container">
              <div className="auth-card">{children}</div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
