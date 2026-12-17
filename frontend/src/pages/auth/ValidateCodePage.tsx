import { type FormEvent, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { StatusAlert } from '../../components/common/StatusAlert';
import { AuthShell } from '../../components/layout/AuthShell';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { authService } from '../../services/authService';

interface ValidateCodeState {
  documentType: string;
  documentNumber: string;
  maskedEmail: string;
  devCode?: string | null;
}

export function ValidateCodePage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { t, translateDynamic } = useLanguage();
  const state = location.state as ValidateCodeState | null;

  const [code, setCode] = useState('');
  const [devCode, setDevCode] = useState<string | null | undefined>(state?.devCode);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (!state?.documentNumber || !state?.documentType) {
    return <Navigate to="/auth/register" replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await authService.validateCode({
        documentType: state.documentType,
        documentNumber: state.documentNumber,
        code,
      });
      navigate('/auth/create-password', {
        state: {
          documentType: state.documentType,
          documentNumber: state.documentNumber,
          code,
        },
      });
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    try {
      const res = await authService.resendRegistrationCode({
        documentType: state.documentType,
        documentNumber: state.documentNumber,
      });
      setDevCode(res.devCode);
      setCooldown(60);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  return (
    <AuthShell>
      <div className="text-center mb-3">
        <span className="home-section-badge mb-2">
          <i className="bi bi-envelope-check" />
          Mi Salud
        </span>
        <h1 className="mb-2">{t('verifyAuthenticationCode')}</h1>
        <p className="text-muted small mb-1">{t('verificationCodeMessage')}</p>
        <p className="fw-bold text-success mb-0">{state.maskedEmail}</p>
      </div>

      {devCode && (
        <div className="alert alert-info text-center small">
          {t('devVerificationCodeNotice')}: <strong>{devCode}</strong>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="code" className="form-label">
            {t('verificationCode')}
          </label>
          <input
            type="text"
            className="form-control"
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
          />
        </div>

        <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

        <div className="d-grid gap-2 mt-4">
          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? t('loading') : t('validate')}
          </button>
          <button
            type="button"
            className="btn btn-outline-primary"
            disabled={cooldown > 0}
            onClick={() => void handleResend()}
          >
            {cooldown > 0 ? `${t('resendInSeconds')} ${cooldown}s` : t('resendCode')}
          </button>
        </div>
      </form>
    </AuthShell>
  );
}
