interface StatusAlertProps {
  variant: 'danger' | 'success' | 'info';
  message: string | null;
  onClose?: () => void;
}

export function StatusAlert({ variant, message, onClose }: StatusAlertProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      className={`alert alert-${variant} alert-dismissible fade show`}
      role="alert"
      aria-live={variant === 'danger' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <span>{message}</span>
      {onClose && (
        <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
      )}
    </div>
  );
}
