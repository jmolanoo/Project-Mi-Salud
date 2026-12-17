import { type FormEvent, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { StatusAlert } from '../../components/common/StatusAlert';
import { AuthShell } from '../../components/layout/AuthShell';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { getDashboardRouteForRole } from '../../utils/routes';

export function LoginPage() {
  const { isAuthenticated, role, login } = useAuth();
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [documentType, setDocumentType] = useState('cc');
  const [documentNumber, setDocumentNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && role) {
    return <Navigate to={getDashboardRouteForRole(role)} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login({ documentType, documentNumber, password });
      navigate(getDashboardRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="text-center mb-4">
        <span className="home-section-badge mb-2">
          <i className="bi bi-person-check" />
          Mi Salud
        </span>
        <h1 className="mb-1">{t('login')}</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="documentType" className="form-label">
            {t('documentType')}
          </label>
          <select
            className="form-select"
            id="documentType"
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            required
          >
            <option value="cc">{t('cc')}</option>
            <option value="ti">{t('ti')}</option>
            <option value="ce">{t('ce')}</option>
            <option value="passport">{t('passport')}</option>
          </select>
        </div>
        <div className="mb-3">
          <label htmlFor="documentNumber" className="form-label">
            {t('documentNumber')}
          </label>
          <input
            type="text"
            className="form-control"
            id="documentNumber"
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            required
          />
        </div>
        <div className="mb-3">
          <label htmlFor="password" className="form-label">
            {t('password')}
          </label>
          <input
            type="password"
            className="form-control"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

        <div className="d-grid mt-4">
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? t('loading') : t('login')}
          </button>
        </div>
      </form>

      <div className="text-center d-flex flex-column gap-2 mt-4 ms-auth-links">
        <Link to="/auth/forgot-password">{t('forgotPassword')}</Link>
        <Link to="/auth/register">{t('dontHaveAccount')}</Link>
      </div>
    </AuthShell>
  );
}
