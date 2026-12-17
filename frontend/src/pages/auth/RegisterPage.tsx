import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusAlert } from '../../components/common/StatusAlert';
import { AuthShell } from '../../components/layout/AuthShell';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { authService } from '../../services/authService';

export function RegisterPage() {
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [documentType, setDocumentType] = useState('cc');
  const [documentNumber, setDocumentNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authService.startRegistration({ documentType, documentNumber });
      navigate('/auth/validate-code', {
        state: {
          documentType,
          documentNumber,
          maskedEmail: result.maskedEmail,
          devCode: result.devCode,
        },
      });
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
          <i className="bi bi-person-plus" />
          Mi Salud
        </span>
        <h1 className="mb-1">{t('register')}</h1>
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

        <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

        <div className="d-grid mt-4">
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? t('loading') : t('continue')}
          </button>
        </div>
      </form>

      <div className="text-center mt-4 ms-auth-links">
        <Link to="/auth/login">{t('alreadyHaveAccount')}</Link>
      </div>
    </AuthShell>
  );
}
