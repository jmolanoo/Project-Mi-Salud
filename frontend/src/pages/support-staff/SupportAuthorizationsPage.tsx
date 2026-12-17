import { useCallback, useEffect, useState } from 'react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderCard } from '../../components/common/OrderCard';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { supportStaffService } from '../../services/supportStaffService';
import type { OrderDto } from '../../types/order';

type SupportTab = 'pending' | 'deliveries';

export function SupportAuthorizationsPage() {
  const { t, translateDynamic } = useLanguage();

  const [activeTab, setActiveTab] = useState<SupportTab>('pending');
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [inDeliveryOrders, setInDeliveryOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [authorizeTarget, setAuthorizeTarget] = useState<OrderDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<OrderDto | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [deliveryTarget, setDeliveryTarget] = useState<OrderDto | null>(null);
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pending, deliveries] = await Promise.all([
        supportStaffService.getPendingAuthorizations(),
        supportStaffService.getInDeliveryMedications(),
      ]);
      setOrders(pending);
      setInDeliveryOrders(deliveries);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmAuthorize = async () => {
    if (!authorizeTarget) return;
    setSubmitting(true);
    try {
      await supportStaffService.authorizeOrder(authorizeTarget.id);
      setAuthorizeTarget(null);
      setSuccess(t('orderAuthorizedSuccess'));
      await loadData();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget || !rejectionReason.trim()) return;
    setSubmitting(true);
    try {
      await supportStaffService.rejectOrder(rejectTarget.id, rejectionReason);
      setRejectTarget(null);
      setRejectionReason('');
      setSuccess(t('orderRejectedSuccess'));
      await loadData();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!deliveryTarget) return;
    setSubmitting(true);
    try {
      await supportStaffService.confirmMedicationDelivery(deliveryTarget.id, deliveryNotes);
      setDeliveryTarget(null);
      setDeliveryNotes('');
      setSuccess(t('medicineDeliveredSuccess'));
      await loadData();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-4 mb-5">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ul className="nav nav-pills mb-3" role="tablist">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            {t('ordersToAuthorize')} ({orders.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'deliveries' ? 'active' : ''}`}
            onClick={() => setActiveTab('deliveries')}
          >
            {t('medicinesInDeliveryTab')} ({inDeliveryOrders.length})
          </button>
        </li>
      </ul>

      <hr />

      {activeTab === 'pending' && (
        <>
          <h2 className="my-3 text-uppercase">{t('ordersToAuthorizeTitle')}</h2>
          {orders.length === 0 ? (
            <EmptyState message={t('noOrdersAwaiting')} />
          ) : (
            <div className="row g-3">
              {orders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showPatient
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                    actions={
                      <div className="d-flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => setAuthorizeTarget(order)}
                        >
                          {t('authorize')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setRejectionReason('');
                            setRejectTarget(order);
                          }}
                        >
                          {t('reject')}
                        </button>
                      </div>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'deliveries' && (
        <>
          <h2 className="my-3 text-uppercase">{t('medicinesInDeliveryTab')}</h2>
          {inDeliveryOrders.length === 0 ? (
            <EmptyState message={t('noMedicinesInDelivery')} />
          ) : (
            <div className="row g-3">
              {inDeliveryOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showPatient
                    showAuthorizedBy
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                    actions={
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setDeliveryNotes('');
                          setDeliveryTarget(order);
                        }}
                      >
                        {t('confirmDeliveryButton')}
                      </button>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmModal
        show={Boolean(authorizeTarget)}
        title={t('confirmAuthorization')}
        submitting={submitting}
        onCancel={() => setAuthorizeTarget(null)}
        onConfirm={() => void handleConfirmAuthorize()}
      >
        {authorizeTarget && (
          <>
            <p>{t('areYouSureAuthorize')}</p>
            <p>
              <strong>{t('orderId')}</strong> {authorizeTarget.id}
            </p>
            <p>
              <strong>{t('description')}</strong> {authorizeTarget.description}
            </p>
            <p className="mb-0">
              <strong>{t('orderBy')}</strong> {authorizeTarget.doctor.firstName}{' '}
              {authorizeTarget.doctor.lastName}
            </p>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(rejectTarget)}
        title={t('rejectOrderTitle')}
        confirmVariant="danger"
        submitting={submitting || !rejectionReason.trim()}
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => void handleConfirmReject()}
      >
        <div className="mb-2">
          <label htmlFor="rejectReasonText" className="form-label">
            <strong>{t('rejectionReason')}</strong>
          </label>
          <textarea
            id="rejectReasonText"
            className="form-control"
            rows={3}
            placeholder={t('rejectionReasonPlaceholder')}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(deliveryTarget)}
        title={t('confirmDeliveryTitle')}
        submitting={submitting}
        onCancel={() => setDeliveryTarget(null)}
        onConfirm={() => void handleConfirmDelivery()}
      >
        {deliveryTarget && (
          <>
            <p>
              <strong>{t('patient')}</strong> {deliveryTarget.patient.firstName}{' '}
              {deliveryTarget.patient.lastName}
            </p>
            <p>
              <strong>{t('description')}</strong> {deliveryTarget.description}
            </p>
            <div className="mb-2">
              <label htmlFor="deliveryNotesInput" className="form-label">
                {t('deliveryNotesOptional')}
              </label>
              <input
                id="deliveryNotesInput"
                type="text"
                className="form-control"
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
              />
            </div>
          </>
        )}
      </ConfirmModal>
      <OrderDetailModal
        order={detailOrder}
        showPatient
        showAuthorizedBy
        patientProfilePath={
          detailOrder?.patient ? `/support-staff/patients/${detailOrder.patient.id}` : undefined
        }
        onClose={() => setDetailOrder(null)}
      />
    </div>
  );
}
