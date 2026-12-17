import { useLanguage } from '../../context/LanguageContext';

export function LoadingSpinner({ fullScreen = false }: { fullScreen?: boolean }) {
  const { t } = useLanguage();
  return (
    <div
      className={`d-flex justify-content-center align-items-center ${
        fullScreen ? 'min-vh-100' : 'py-5'
      }`}
    >
      <div className="text-center p-4 rounded-4 bg-white border shadow-sm">
        <div className="spinner-border text-success" role="status" aria-hidden="true" />
        <p className="mt-2 text-muted small fw-semibold mb-0">{t('loading')}</p>
      </div>
    </div>
  );
}
