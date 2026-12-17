import { type ReactNode, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface ConfirmModalProps {
  show: boolean;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  submitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  show,
  title,
  children,
  confirmLabel,
  confirmVariant = 'primary',
  submitting = false,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!show) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [show, submitting, onCancel]);

  if (!show) {
    return null;
  }

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={() => !submitting && onCancel()}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{title}</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              disabled={submitting}
              onClick={onCancel}
            />
          </div>
          <div className="modal-body">{children}</div>
          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={onCancel}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              className={`btn btn-${confirmVariant}`}
              disabled={submitting}
              onClick={onConfirm}
            >
              {confirmLabel ?? t('confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
