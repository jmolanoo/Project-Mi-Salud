import { useCallback, useEffect, useState } from 'react';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderCard } from '../../components/common/OrderCard';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import { profileService } from '../../services/profileService';
import type { OrderDto, PatientMedicinesResponse } from '../../types/order';
import { formatDateTime } from '../../utils/formatters';

type TabKey = 'request' | 'pending' | 'received';

export function PatientMedicinesPage() {
  const { user, setUser } = useAuth();
  const { language, t, translateDynamic } = useLanguage();

  const [activeTab, setActiveTab] = useState<TabKey>('request');
  const [data, setData] = useState<PatientMedicinesResponse | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address ?? '');
  const [editingAddress, setEditingAddress] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);

  const loadMedicines = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await patientService.getMedicines();
      setData(response);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadMedicines();
  }, [loadMedicines]);

  const handleOpenConfirm = () => {
    if (!selectedOrderId) {
      setError(t('pleaseSelectOrder'));
      return;
    }
    setError(null);
    setDeliveryAddress(user?.address ?? '');
    setEditingAddress(false);
    setShowConfirmModal(true);
  };

  const handleConfirmDelivery = async () => {
    if (!selectedOrderId || !user) return;
    setSubmitting(true);
    try {
      if (editingAddress && deliveryAddress.trim() && deliveryAddress.trim() !== user.address) {
        const updatedProfile = await profileService.updateProfile({
          email: user.email,
          phoneNumber: user.phoneNumber,
          address: deliveryAddress.trim(),
          department: user.department,
          city: user.city,
        });
        setUser(updatedProfile);
      }
      await patientService.requestMedicineDelivery(Number(selectedOrderId));
      setShowConfirmModal(false);
      setSelectedOrderId('');
      await loadMedicines();
      setActiveTab('pending');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-4 mb-5">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

      <ul className="nav nav-pills" role="tablist">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'request' ? 'active' : ''}`}
            onClick={() => setActiveTab('request')}
          >
            {t('requestMedicines')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            {t('pendingMedicines')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'received' ? 'active' : ''}`}
            onClick={() => setActiveTab('received')}
          >
            {t('medicinesReceived')}
          </button>
        </li>
      </ul>

      <hr />

      {activeTab === 'request' && (
        <div className="row align-items-center ms-md-5 mb-5">
          <div className="col-md-6 mb-5">
            <h1>{t('requestMedicinesDescription')}</h1>
            <h5 className="mt-4">{t('selectMedicineOrder')}</h5>
            <div className="mb-3">
              <select
                className="form-select"
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                required
              >
                <option value="" disabled>
                  {t('selectOrder')}
                </option>
                {data.authorizedOrders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {translateDynamic(`order.type.${order.orderType}`, order.orderType)} -{' '}
                    {formatDateTime(order.createdAt, language)}
                  </option>
                ))}
              </select>
            </div>
            <div className="action-buttons">
              <button type="button" className="btn btn-primary" onClick={handleOpenConfirm}>
                {t('continue')}
              </button>
            </div>
          </div>
          <div className="col-md-6 mb-5">
            <div className="d-flex justify-content-center align-items-center flex-column mt-4">
              <div className="mt-3">
                <img
                  src="/img/delivery-preview.png"
                  alt="delivery"
                  className="img-fluid"
                  style={{ width: 400 }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'pending' && (
        <div className="mb-5">
          <h2 className="mb-4">{t('yourPendingMedicines')}</h2>
          {data.inDeliveryOrders.length === 0 ? (
            <EmptyState message={t('noHaveMedicines')} />
          ) : (
            <div className="row g-3">
              {data.inDeliveryOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showAuthorizedBy
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'received' && (
        <div className="mb-5">
          <h2 className="mb-4">{t('yourMedicinesReceived')}</h2>
          {data.completedOrders.length === 0 ? (
            <EmptyState message={t('noHaveMedicinesReceived')} />
          ) : (
            <div className="row g-3">
              {data.completedOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showAuthorizedBy
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmModal
        show={showConfirmModal}
        title={t('confirmDeliveryRequest')}
        submitting={submitting}
        onCancel={() => setShowConfirmModal(false)}
        onConfirm={() => void handleConfirmDelivery()}
      >
        <p>{t('confirmAddress')}</p>
        {editingAddress ? (
          <div className="mb-2">
            <label htmlFor="deliveryAddressInput" className="form-label">
              <strong>{t('address')}</strong>
            </label>
            <input
              id="deliveryAddressInput"
              type="text"
              className="form-control"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              required
            />
          </div>
        ) : (
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <strong>{t('address')}</strong> {user?.address}
            </div>
            <button
              type="button"
              className="btn btn-link btn-sm"
              onClick={() => setEditingAddress(true)}
            >
              {t('editAddressInline')}
            </button>
          </div>
        )}
      </ConfirmModal>
      <OrderDetailModal
        order={detailOrder}
        showAuthorizedBy
        onClose={() => setDetailOrder(null)}
      />
    </div>
  );
}
