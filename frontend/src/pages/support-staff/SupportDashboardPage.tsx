import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ServiceCard } from '../../components/common/ServiceCard';
import { WelcomeBanner } from '../../components/common/WelcomeBanner';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService } from '../../services/dashboardService';
import type { SupportDashboardDto } from '../../types/dashboard';
import { formatDateTime } from '../../utils/formatters';

export function SupportDashboardPage() {
  const { user } = useAuth();
  const { language, t, translateDynamic } = useLanguage();
  const [data, setData] = useState<SupportDashboardDto | null>(null);

  useEffect(() => {
    let active = true;
    dashboardService
      .getSupportDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        // non-blocking
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container-fluid px-lg-3 mb-5">
      <WelcomeBanner
        firstName={user?.firstName ?? ''}
        message={t('welcomeSupportStaff')}
        imageSrc="/img/support-home-preview.png"
        imageAlt="Support staff portal"
      />

      {data && (
        <div className="mt-4 d-flex flex-column gap-4">
          <div className="row g-3">
            <div className="col-6 col-md-3">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-1">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--sky">
                    <i className="bi bi-calendar2-check" />
                  </span>
                  <span className="ms-kpi-value">{data.todayScheduled}</span>
                </div>
                <span className="ms-kpi-label">{t('appointment.status.SCHEDULED')}</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ms-kpi-tile ms-kpi-tile--accent ms-animate-fade-up ms-stagger-2">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--mint">
                    <i className="bi bi-door-open" />
                  </span>
                  <span className="ms-kpi-value">{data.todayCheckedIn}</span>
                </div>
                <span className="ms-kpi-label">{t('appointment.status.CHECKED_IN')}</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--amber">
                    <i className="bi bi-shield-exclamation" />
                  </span>
                  <span className="ms-kpi-value">{data.pendingAuthorizationsCount}</span>
                </div>
                <span className="ms-kpi-label">{t('pendingOrdersMetric')}</span>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--slate">
                    <i className="bi bi-truck" />
                  </span>
                  <span className="ms-kpi-value">{data.inDeliveryMedicationsCount}</span>
                </div>
                <span className="ms-kpi-label">{t('inDeliveryMedsMetric')}</span>
              </div>
            </div>
          </div>

          <div className="card ms-animate-fade-up">
            <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="d-flex align-items-center gap-2">
                <i className="bi bi-list-check text-success" />
                {t('slaQueueTitle')}
              </span>
              <Link to="/support-staff/authorizations" className="btn btn-sm btn-primary">
                {t('authorizeOrders')}
                <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
            <div className="card-body p-0">
              {data.oldestPendingOrders.length === 0 ? (
                <p className="text-muted p-4 mb-0 text-center">{t('noPendingAuthorizations')}</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-hover mb-0">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>{t('typeOfAppointment')}</th>
                        <th>{t('patient')}</th>
                        <th>{t('attendedBy')}</th>
                        <th>{t('date')}</th>
                        <th>{t('waitingDaysLabel')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.oldestPendingOrders.map((o) => (
                        <tr key={o.orderId}>
                          <td className="fw-bold">#{o.orderId}</td>
                          <td>{translateDynamic(`order.type.${o.orderType}`, o.orderType)}</td>
                          <td className="fw-medium">{o.patientName}</td>
                          <td>{o.doctorName}</td>
                          <td className="small text-muted">{formatDateTime(o.createdAt, language)}</td>
                          <td>
                            <span
                              className={`badge ${
                                o.waitingDays >= 2 ? 'ms-pill-danger' : 'ms-pill-neutral'
                              }`}
                            >
                              {o.waitingDays}d {o.waitingDays >= 2 ? `(${t('overdueBadge')})` : ''}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <section className="services mt-4 ms-animate-fade-up">
        <div className="d-flex align-items-center mb-3">
          <h2 className="mb-0">{t('featuredServices')}</h2>
        </div>
        <div className="row g-3">
          <ServiceCard
            iconSrc="/img/scheduled-icon.png"
            label={t('receptionDesk')}
            to="/support-staff/reception"
            colClass="col-md-4"
          />
          <ServiceCard
            iconSrc="/img/history-icon.png"
            label={t('helpPatients')}
            to="/support-staff/patients"
            colClass="col-md-4"
          />
          <ServiceCard
            iconSrc="/img/authorized-icon.png"
            label={t('authorizeOrders')}
            to="/support-staff/authorizations"
            colClass="col-md-4"
          />
        </div>
      </section>
    </div>
  );
}
