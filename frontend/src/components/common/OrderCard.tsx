import type { ReactNode } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { pdfService } from '../../services/pdfService';
import type { OrderDto } from '../../types/order';
import { formatDateTime } from '../../utils/formatters';

interface OrderCardProps {
  order: OrderDto;
  showPatient?: boolean;
  showAuthorizedBy?: boolean;
  showStatus?: boolean;
  compact?: boolean;
  onViewDetails?: () => void;
  actions?: ReactNode;
}

export const ORDER_STATUS_BADGE: Record<string, string> = {
  PENDING: 'ms-pill-aqua-soft',
  PENDING_AUTHORIZATION: 'ms-pill-aqua-soft',
  REQUESTING: 'ms-pill-aqua-soft',
  AUTHORIZED: 'ms-pill-primary',
  REJECTED: 'ms-pill-danger',
  IN_DELIVERY: 'ms-pill-primary',
  COMPLETED: 'ms-pill-neutral',
};

export function OrderCard({
  order,
  showPatient = false,
  showAuthorizedBy = false,
  showStatus = false,
  compact = false,
  onViewDetails,
  actions,
}: OrderCardProps) {
  const { language, t, translateDynamic } = useLanguage();

  if (compact) {
    const primaryItemLabel =
      order.items && order.items.length > 0
        ? order.items.length > 1
          ? `${order.items[0].itemName} (+${order.items.length - 1})`
          : order.items[0].itemName
        : null;

    return (
      <div className="card h-100 ms-hover-lift overflow-hidden">
        <div className="card-header py-2 px-3 d-flex flex-wrap justify-content-between align-items-start gap-2">
          <div className="overflow-hidden" style={{ flex: '1 1 150px', minWidth: 0 }}>
            <div className="fw-bold text-truncate">
              <i className="bi bi-file-medical text-success me-1" />
              {translateDynamic(`order.type.${order.orderType}`, order.orderType)}
            </div>
            {primaryItemLabel && (
              <div className="small text-muted fw-normal text-truncate">{primaryItemLabel}</div>
            )}
          </div>
          {showStatus && (
            <span
              className={`badge text-wrap text-start ${ORDER_STATUS_BADGE[order.status] ?? 'ms-pill-neutral'}`}
              style={{ maxWidth: '100%' }}
            >
              {translateDynamic(`order.status.${order.status}`, order.status)}
            </span>
          )}
        </div>

        <div className="card-body p-3 d-flex flex-column">
          <div className="d-flex flex-column gap-1 small text-muted mb-3">
            <div className="text-truncate">
              <i className="bi bi-calendar3 text-success me-1" />
              <strong className="text-dark">{t('date')}</strong>{' '}
              {formatDateTime(order.createdAt, language)}
            </div>
            <div className="text-truncate">
              <i className="bi bi-person-badge text-success me-1" />
              <strong className="text-dark">{t('orderBy')}</strong> {order.doctor.firstName}{' '}
              {order.doctor.lastName}
            </div>
            {showPatient && order.patient && (
              <div className="text-truncate">
                <i className="bi bi-person text-success me-1" />
                <strong className="text-dark">{t('patient')}</strong> {order.patient.firstName}{' '}
                {order.patient.lastName}
              </div>
            )}
          </div>

          {(onViewDetails || actions) && (
            <div className="mt-auto pt-2 border-top d-flex flex-wrap gap-2 justify-content-between align-items-center">
              {onViewDetails && (
                <button type="button" className="btn btn-sm btn-secondary" onClick={onViewDetails}>
                  {t('moreDetails')}
                </button>
              )}
              {actions && <div className="d-flex flex-wrap gap-2 ms-auto">{actions}</div>}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="card mb-4 ms-hover-lift">
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <span className="fw-bold">
            <i className="bi bi-file-medical text-success me-2" />
            {t('orderFor')}
            {translateDynamic(`order.type.${order.orderType}`, order.orderType)}
          </span>
          <div className="small text-muted fw-normal">{formatDateTime(order.createdAt, language)}</div>
        </div>
        {showStatus && (
          <span className={`badge ${ORDER_STATUS_BADGE[order.status] ?? 'ms-pill-neutral'}`}>
            {translateDynamic(`order.status.${order.status}`, order.status)}
          </span>
        )}
      </div>

      <div className="card-body">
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

        <div className="row g-2 small text-muted mb-2">
          <div className="col-md-6">
            <i className="bi bi-person-badge me-1 text-success" />
            <strong className="text-dark">{t('orderBy')}</strong> {order.doctor.firstName}{' '}
            {order.doctor.lastName} ({formatDateTime(order.createdAt, language)})
          </div>
          {showPatient && order.patient && (
            <div className="col-md-6">
              <i className="bi bi-person me-1 text-success" />
              <strong className="text-dark">{t('patient')}</strong> {order.patient.firstName}{' '}
              {order.patient.lastName}
            </div>
          )}
        </div>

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
          <p className="mb-2 small">
            <strong>{t('deliveryNotesLabel')}</strong> {order.deliveryNotes}
          </p>
        )}

        <div className="mt-3 pt-2 border-top d-flex flex-wrap gap-2 justify-content-between align-items-center">
          {(order.status === 'AUTHORIZED' ||
            order.status === 'IN_DELIVERY' ||
            order.status === 'COMPLETED') && (
            <button
              type="button"
              className="btn btn-sm btn-outline-primary"
              onClick={() => void pdfService.downloadOrderPdf(order.id)}
            >
              <i className="bi bi-file-earmark-pdf me-1" />
              {t('downloadOrderPdf')}
            </button>
          )}
          {actions && <div className="ms-auto d-flex flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
