import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderCard } from '../../components/common/OrderCard';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import type { OrderDto, PatientAuthorizationsResponse } from '../../types/order';

type TabKey = 'authorized' | 'request' | 'pending' | 'completed' | 'rejected';

export function PatientAuthorizationsPage() {
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TabKey>('authorized');
  const [data, setData] = useState<PatientAuthorizationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await patientService.getAuthorizations();
      setData(response);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleProceed = (order: OrderDto) => {
    if (order.orderType === 'MEDICATION') {
      navigate('/patient/medicines');
    } else if (
      order.orderType === 'LAB_APPOINTMENT' ||
      order.orderType === 'SPECIALIST_APPOINTMENT'
    ) {
      navigate('/patient/appointments/schedule');
    } else {
      navigate('/patient/appointments');
    }
  };

  const handleRequestAuthorization = async (orderId: number) => {
    setBusyId(orderId);
    try {
      await patientService.requestAuthorization(orderId);
      await loadData();
      setActiveTab('pending');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setBusyId(null);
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
            className={`nav-link ${activeTab === 'authorized' ? 'active' : ''}`}
            onClick={() => setActiveTab('authorized')}
          >
            {t('AuthorizedOrders')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'request' ? 'active' : ''}`}
            onClick={() => setActiveTab('request')}
          >
            {t('authorizeOrder')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'pending' ? 'active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            {t('pendingOrders')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            {t('completedOrders')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'rejected' ? 'active' : ''}`}
            onClick={() => setActiveTab('rejected')}
          >
            {t('rejectedOrders')}
          </button>
        </li>
      </ul>

      <hr />

      {activeTab === 'authorized' && (
        <div>
          <h2 className="mb-4">{t('yourAutorizedOrders')}</h2>
          {data.authorizedOrders.length === 0 ? (
            <EmptyState message={t('noOrdersAuthorized')} />
          ) : (
            <div className="row g-3">
              {data.authorizedOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showAuthorizedBy
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                    actions={
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleProceed(order)}
                      >
                        {t('proceed')}
                      </button>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'request' && (
        <div>
          <h2 className="mb-4">{t('requestOrderAuthorization')}</h2>
          {data.requestingOrders.length === 0 ? (
            <EmptyState message={t('noOrdersToRequest')} />
          ) : (
            <div className="row g-3">
              {data.requestingOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
                    showStatus
                    compact
                    onViewDetails={() => setDetailOrder(order)}
                    actions={
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busyId === order.id}
                        onClick={() => void handleRequestAuthorization(order.id)}
                      >
                        {t('requestAuthorization')}
                      </button>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'pending' && (
        <div>
          <h2 className="mb-4">{t('ordersAwaitingAuthorization')}</h2>
          {data.pendingOrders.length === 0 ? (
            <EmptyState message={t('noOrdersAwaiting')} />
          ) : (
            <div className="row g-3">
              {data.pendingOrders.map((order) => (
                <div className="col-md-6 col-xl-4" key={order.id}>
                  <OrderCard
                    order={order}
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

      {activeTab === 'completed' && (
        <div>
          <h3 className="mb-4">{t('ordersCompleted')}</h3>
          {data.completedOrders.length === 0 ? (
            <EmptyState message={t('noOrdersCompleted')} />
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

      {activeTab === 'rejected' && (
        <div>
          <h3 className="mb-4">{t('rejectedOrders')}</h3>
          {data.rejectedOrders.length === 0 ? (
            <EmptyState message={t('noOrdersRejected')} />
          ) : (
            <div className="row g-3">
              {data.rejectedOrders.map((order) => (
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

      <OrderDetailModal
        order={detailOrder}
        showAuthorizedBy
        onClose={() => setDetailOrder(null)}
      />
    </div>
  );
}
