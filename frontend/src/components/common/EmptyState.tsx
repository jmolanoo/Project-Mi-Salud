interface EmptyStateProps {
  message: string;
  imageWidth?: number;
  imageSrc?: string;
}

export function EmptyState({
  message,
  imageWidth = 320,
  imageSrc = '/img/no-have-preview.png',
}: EmptyStateProps) {
  return (
    <div className="card ms-animate-fade-up">
      <div className="card-body py-5 text-center d-flex flex-column align-items-center justify-content-center">
        <img
          src={imageSrc}
          alt={message}
          className="img-fluid mb-3"
          style={{ width: imageWidth, maxWidth: '100%' }}
        />
        <h5 className="text-muted fw-semibold mb-0">{message}</h5>
      </div>
    </div>
  );
}
