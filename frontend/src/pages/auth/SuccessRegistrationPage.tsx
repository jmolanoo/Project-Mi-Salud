import { useNavigate } from 'react-router-dom';
import { AuthShell } from '../../components/layout/AuthShell';
import { useLanguage } from '../../context/LanguageContext';

export function SuccessRegistrationPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <AuthShell>
      <div className="text-center py-3">
        <div
          className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
          style={{ width: 72, height: 72, backgroundColor: 'var(--ms-mint-soft)' }}
        >
          <i className="bi bi-check-circle-fill fs-1 text-success" />
        </div>
        <h1 className="mb-3">{t('registerSuccess')}</h1>
        <p className="text-muted mb-4">{t('registerSuccessMessage')}</p>
        <div className="d-grid">
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => navigate('/auth/login')}
          >
            {t('login')}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}
