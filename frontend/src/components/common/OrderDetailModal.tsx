import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { pdfService } from '../../services/pdfService';
import type { OrderDto } from '../../types/order';
import { formatDateTime } from '../../utils/formatters';
import { ORDER_STATUS_BADGE } from './OrderCard';

interface OrderDetailModalProps {
  order: OrderDto | null;
  showPatient?: boolean;
  showAuthorizedBy?: boolean;
  patientProfilePath?: string;
  onClose: () => void;
}

export function OrderDetailModal({
  order,
  showPatient = false,
  showAuthorizedBy = false,
  patientProfilePath,
  onClose,
}: OrderDetailModalProps) {
  const { language, t, translateDynamic } = useLanguage();

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) {
    return null;
  }

  const canDownloadPdf =
    order.status === 'AUTHORIZED' ||
    order.status === 'IN_DELIVERY' ||
    order.status === 'COMPLETED';

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header gap-2">
            <h5 className="modal-title d-flex align-items-center gap-2 mb-0">
              <i className="bi bi-file-medical text-success" />
              <span>
                {t('orderDetails')} #{order.id}
              </span>
            </h5>
            <span className={`badge ${ORDER_STATUS_BADGE[order.status] ?? 'ms-pill-neutral'}`}>
              {translateDynamic(`order.status.${order.status}`, order.status)}
            </span>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>

          <div className="modal-body">
            <div className="row g-2 small mb-3">
              <div className="col-md-6">
                <strong>{t('orderFor')}</strong>
                {translateDynamic(`order.type.${order.orderType}`, order.orderType)}
              </div>
              <div className="col-md-6">
                <strong>{t('date')}</strong> {formatDateTime(order.createdAt, language)}
              </div>
              <div className="col-md-6">
                <strong>{t('orderBy')}</strong> {order.doctor.firstName} {order.doctor.lastName}
              </div>
              {showPatient && order.patient && (
                <>
                  <div className="col-md-6">
                    <strong>{t('patient')}</strong> {order.patient.firstName}{' '}
                    {order.patient.lastName}
                  </div>
                  <div className="col-md-6">
                    <strong>{t('documentLabel')}</strong> {order.patient.documentNumber}
                  </div>
                </>
              )}
            </div>

            <p className="mb-3">
              <strong>{t('description')}</strong> {order.description}
            </p>

            {order.items && order.items.length > 0 && (
              <div className="table-responsive mb-3 rounded-3 border">
                <table className="table table-sm mb-0">
                  <thead>
                    <tr>
                      <th>{t('itemNameLabel')}</th>
                      <th>{t('dosageLabel')}</th>
                      <th>{t('frequencyLabel')}</th>
                      <th>{t('durationLabel')}</th>
                      <th>{t('quantityLabel')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <span className="fw-semibold">{item.itemName}</span>
                          {item.code ? ` (${item.code})` : ''}
                          {item.instructions && (
                            <div className="small text-muted">{item.instructions}</div>
                          )}
                        </td>
                        <td>
                          {item.dosage ?? '-'} {item.route ? `(${item.route})` : ''}
                        </td>
                        <td>{item.frequency ?? '-'}</td>
                        <td>{item.duration ?? '-'}</td>
                        <td>{item.quantity ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {showAuthorizedBy && order.authorizedBy && (
              <div className="p-2 px-3 rounded-3 bg-light border small mt-2 mb-2">
                <div>
                  <strong>{t('authorizedBy')}</strong> {order.authorizedBy.firstName}{' '}
                  {order.authorizedBy.lastName} ({formatDateTime(order.authorizedAt, language)})
                </div>
                {order.expiresAt && order.status === 'AUTHORIZED' && (
                  <div className="text-muted">
                    <strong>{t('expiresOn')}</strong>
                    {formatDateTime(order.expiresAt, language)}
                  </div>
                )}
              </div>
            )}

            {order.status === 'REJECTED' && order.rejectionReason && (
              <div className="alert alert-danger py-2 mt-2 mb-2 small">
                <strong>{t('rejectionReason')}</strong> {order.rejectionReason}
              </div>
            )}

            {order.deliveredAt && (
              <p className="mb-1 text-success small fw-semibold">
                <i className="bi bi-check-circle-fill me-1" />
                {t('deliveredOn')}
                {formatDateTime(order.deliveredAt, language)}
              </p>
            )}

            {order.deliveryNotes && (
              <p className="mb-0 small">
                <strong>{t('deliveryNotesLabel')}</strong> {order.deliveryNotes}
              </p>
            )}
          </div>

          <div className="modal-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              {canDownloadPdf && (
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => void pdfService.downloadOrderPdf(order.id)}
                >
                  <i className="bi bi-file-earmark-pdf me-1" />
                  {t('downloadOrderPdf')}
                </button>
              )}
            </div>
            <div className="d-flex flex-wrap gap-2 ms-auto">
              {patientProfilePath && order.patient && (
                <Link to={patientProfilePath} className="btn btn-outline-primary" onClick={onClose}>
                  <i className="bi bi-person-vcard me-1" />
                  {t('viewPatientInfo')}
                </Link>
              )}
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
