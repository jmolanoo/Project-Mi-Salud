import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

export function AuthNavbar() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <header className="auth-nav d-flex justify-content-between align-items-center">
      <div className="d-flex align-items-center gap-3">
        <Link to="/home" className="d-inline-flex align-items-center text-decoration-none">
          <img
            src="/img/logo-1.png"
            alt="Mi Salud"
            width={70}
            height={44}
            style={{ objectFit: 'contain' }}
          />
        </Link>
        <Link to="/home" className="nav-link d-inline-flex align-items-center gap-1">
          <i className="bi bi-arrow-left-short fs-5" />
          {t('home')}
        </Link>
      </div>

      <div className="dropdown">
        <button
          type="button"
          className="btn btn-secondary btn-sm rounded-pill px-3 dropdown-toggle"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        >
          <i className="bi bi-globe2 me-1 text-success" />
          {t('language')} ({language.toUpperCase()})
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
    </header>
  );
}
