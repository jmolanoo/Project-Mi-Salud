import { type FormEvent, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { StatusAlert } from '../../components/common/StatusAlert';
import { AuthShell } from '../../components/layout/AuthShell';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { authService } from '../../services/authService';

interface CreatePasswordState {
  documentType: string;
  documentNumber: string;
  code: string;
}

export function CreatePasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, translateDynamic } = useLanguage();
  const state = location.state as CreatePasswordState | null;

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!state?.documentNumber || !state?.code) {
    return <Navigate to="/auth/register" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await authService.completeRegistration({
        documentType: state.documentType,
        documentNumber: state.documentNumber,
        code: state.code,
        password,
        confirmPassword,
      });
      navigate('/auth/success-registration', { replace: true });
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
          <i className="bi bi-key" />
          Mi Salud
        </span>
        <h1 className="mb-1">{t('createPassword')}</h1>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="password" className="form-label">
            {t('newPassword')}
          </label>
          <input
            type="password"
            className="form-control"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={4}
          />
        </div>
        <div className="mb-3">
          <label htmlFor="confirmPassword" className="form-label">
            {t('confirmPassword')}
          </label>
          <input
            type="password"
            className="form-control"
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={4}
          />
        </div>

        <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

        <div className="d-grid mt-4">
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? t('loading') : t('create')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
