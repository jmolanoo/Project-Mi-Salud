import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StatusAlert } from '../../components/common/StatusAlert';
import { AuthShell } from '../../components/layout/AuthShell';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { authService } from '../../services/authService';

type Step = 'identify' | 'reset' | 'done';

export function ForgotPasswordPage() {
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('identify');
  const [documentType, setDocumentType] = useState('cc');
  const [documentNumber, setDocumentNumber] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleStart = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await authService.startForgotPassword({ documentType, documentNumber });
      setMaskedEmail(res.maskedEmail);
      setDevCode(res.devCode);
      setStep('reset');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await authService.resetPassword({
        documentType,
        documentNumber,
        code,
        newPassword,
        confirmPassword,
      });
      setStep('done');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <div className="text-center mb-3">
        <span className="home-section-badge mb-2">
          <i className="bi bi-shield-check" />
          Mi Salud
        </span>
        <h1 className="mb-1">{t('recoverPasswordTitle')}</h1>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

      {step === 'identify' && (
        <>
          <p className="text-center text-muted small mb-3">{t('recoverPasswordSubtitle')}</p>
          <form onSubmit={handleStart}>
            <div className="mb-3">
              <label htmlFor="fpDocType" className="form-label">
                {t('documentType')}
              </label>
              <select
                id="fpDocType"
                className="form-select"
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
              <label htmlFor="fpDocNumber" className="form-label">
                {t('documentNumber')}
              </label>
              <input
                id="fpDocNumber"
                type="text"
                className="form-control"
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                required
              />
            </div>
            <div className="d-grid mt-4">
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? t('loading') : t('continue')}
              </button>
            </div>
          </form>
          <div className="text-center mt-4 ms-auth-links">
            <Link to="/auth/login">{t('alreadyHaveAccount')}</Link>
          </div>
        </>
      )}

      {step === 'reset' && (
        <>
          <p className="text-center text-muted small mb-1">{t('verificationCodeMessage')}</p>
          <p className="text-center fw-bold text-success">{maskedEmail}</p>
          {devCode && (
            <div className="alert alert-info text-center small">
              {t('devVerificationCodeNotice')}: <strong>{devCode}</strong>
            </div>
          )}
          <form onSubmit={handleReset}>
            <div className="mb-3">
              <label htmlFor="fpCode" className="form-label">
                {t('verificationCode')}
              </label>
              <input
                id="fpCode"
                type="text"
                className="form-control"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="fpNewPass" className="form-label">
                {t('newPassword')}
              </label>
              <input
                id="fpNewPass"
                type="password"
                className="form-control"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={4}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="fpConfirmPass" className="form-label">
                {t('confirmPassword')}
              </label>
              <input
                id="fpConfirmPass"
                type="password"
                className="form-control"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={4}
                required
              />
            </div>
            <div className="d-grid mt-4">
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                {submitting ? t('loading') : t('saveChanges')}
              </button>
            </div>
          </form>
        </>
      )}

      {step === 'done' && (
        <div className="text-center">
          <div className="alert alert-success">{t('resetPasswordSuccess')}</div>
          <div className="d-grid mt-3">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => navigate('/auth/login')}
            >
              {t('login')}
            </button>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
