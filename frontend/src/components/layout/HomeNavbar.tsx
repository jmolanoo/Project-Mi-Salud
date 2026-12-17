import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getDashboardRouteForRole } from '../../utils/routes';

export function HomeNavbar() {
  const { language, setLanguage, t } = useLanguage();
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="home-navbar-wrapper" id="navbar">
      <div className="container home-navbar">
        <nav className="navbar navbar-expand-lg">
          <div className="container-fluid px-0">
            <Link className="navbar-brand d-flex align-items-center gap-2" to="/home">
              <img src="/img/logo-1.png" alt="Mi Salud" width={74} height={48} style={{ objectFit: 'contain' }} />
            </Link>
            <button
              className="navbar-toggler border-0"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarNavDropdown"
              aria-controls="navbarNavDropdown"
              aria-expanded="false"
              aria-label="Toggle navigation"
            >
              <span className="navbar-toggler-icon" />
            </button>
            <div className="collapse navbar-collapse" id="navbarNavDropdown">
              <div className="ms-auto d-flex flex-wrap align-items-center gap-2 mt-3 mt-lg-0">
                <div className="dropdown">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm dropdown-toggle rounded-pill px-3"
                    data-bs-toggle="dropdown"
                    aria-expanded="false"
                  >
                    <i className="bi bi-globe2 me-1 text-success" />
                    {language.toUpperCase()}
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

                {isAuthenticated && role ? (
                  <button
                    type="button"
                    className="btn btn-primary rounded-pill px-4"
                    onClick={() => navigate(getDashboardRouteForRole(role))}
                  >
                    <i className="bi bi-grid-1x2 me-2" />
                    {t('goToPortal')}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-outline-primary rounded-pill px-4"
                      onClick={() => navigate('/auth/login')}
                    >
                      {t('login')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary rounded-pill px-4"
                      onClick={() => navigate('/auth/register')}
                    >
                      {t('register')}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}
