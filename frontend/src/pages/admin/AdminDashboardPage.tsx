import { useEffect, useState } from 'react';
import { DonutChartCard } from '../../components/common/DonutChartCard';
import { ServiceCard } from '../../components/common/ServiceCard';
import { SimpleBarChart } from '../../components/common/SimpleBarChart';
import { WelcomeBanner } from '../../components/common/WelcomeBanner';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService } from '../../services/dashboardService';
import type { AdminAnalyticsDto } from '../../types/dashboard';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { t, translateDynamic } = useLanguage();
  const [data, setData] = useState<AdminAnalyticsDto | null>(null);

  useEffect(() => {
    let active = true;
    dashboardService
      .getAdminDashboard()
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
        message={t('welcomeAdmin')}
        imageSrc="/img/medical-home-preview.png"
        imageAlt="Admin portal"
      />

      {data && (
        <div className="mt-4 d-flex flex-column gap-4">
          {/* Executive KPI Strip */}
          <div className="row g-3">
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-1">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--sky">
                    <i className="bi bi-people" />
                  </span>
                  <span className="ms-kpi-value">{data.totalPatients}</span>
                </div>
                <span className="ms-kpi-label">{t('kpiPatientsLabel')}</span>
              </div>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-kpi-tile--accent ms-animate-fade-up ms-stagger-2">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--mint">
                    <i className="bi bi-heart-pulse" />
                  </span>
                  <span className="ms-kpi-value">{data.totalDoctors}</span>
                </div>
                <span className="ms-kpi-label">{t('kpiDoctorsLabel')}</span>
              </div>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-3">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--slate">
                    <i className="bi bi-person-badge" />
                  </span>
                  <span className="ms-kpi-value">{data.totalSupportStaff}</span>
                </div>
                <span className="ms-kpi-label">{t('kpiSupportLabel')}</span>
              </div>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--mint">
                    <i className="bi bi-check2-all" />
                  </span>
                  <span className="ms-kpi-value">{data.completionRatePercent}%</span>
                </div>
                <span className="ms-kpi-label">{t('kpiCompletionRate')}</span>
              </div>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-5">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--coral">
                    <i className="bi bi-person-x" />
                  </span>
                  <span className="ms-kpi-value">{data.noShowRatePercent}%</span>
                </div>
                <span className="ms-kpi-label">{t('kpiNoShowRate')}</span>
              </div>
            </div>
            <div className="col-6 col-md-4 col-xl-2">
              <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-6">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="ms-kpi-icon ms-kpi-icon--amber">
                    <i className="bi bi-stopwatch" />
                  </span>
                  <span className="ms-kpi-value">{data.avgAuthorizationHours}h</span>
                </div>
                <span className="ms-kpi-label">{t('kpiAvgAuthHours')}</span>
              </div>
            </div>
          </div>

          {/* Charts Bento Row */}
          <div className="row g-3">
            <div className="col-lg-4">
              <DonutChartCard
                title={t('clinicalOutcomeChartTitle')}
                totalLabel={t('appointments')}
                totalValue={data.totalAppointments}
                segments={[
                  {
                    label: t('order.status.AUTHORIZED'),
                    value: data.authorizedOrders,
                    color: '#2a9d8f',
                  },
                  {
                    label: t('order.status.PENDING'),
                    value: data.pendingOrders,
                    color: '#84cbb7',
                  },
                  {
                    label: t('order.status.REJECTED'),
                    value: data.rejectedOrders,
                    color: '#d64545',
                  },
                ]}
              />
            </div>
            <div className="col-lg-4">
              <SimpleBarChart
                title={t('chartBySpecialty')}
                items={data.appointmentsBySpecialty}
                translateLabel={(raw) => translateDynamic(`appointment.type.${raw}`, raw)}
                emptyMessage={t('noAppointments')}
              />
            </div>
            <div className="col-lg-4">
              <SimpleBarChart
                title={t('chartByStatus')}
                items={data.appointmentsByStatus}
                translateLabel={(raw) => translateDynamic(`appointment.status.${raw}`, raw)}
                emptyMessage={t('noAppointments')}
              />
            </div>
          </div>

          {/* Doctor Occupancy Card */}
          <div className="card ms-animate-fade-up">
            <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span className="d-flex align-items-center gap-2">
                <i className="bi bi-bar-chart-line text-success" />
                {t('doctorOccupancyTitle')}
              </span>
              {data.pendingScheduleBlocks > 0 && (
                <span className="badge ms-pill-aqua-soft">
                  {t('pendingBlocksLabel')}: {data.pendingScheduleBlocks}
                </span>
              )}
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead>
                    <tr>
                      <th>{t('attendedBy')}</th>
                      <th>{t('specialty')}</th>
                      <th>{t('occupancyLabel')}</th>
                      <th>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.doctorOccupancy.map((doc) => (
                      <tr key={doc.doctorId}>
                        <td className="fw-semibold">{doc.doctorName}</td>
                        <td>
                          {doc.specialty ? (
                            <span className="badge ms-pill-neutral">
                              {translateDynamic(`appointment.type.${doc.specialty}`, doc.specialty)}
                            </span>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td style={{ minWidth: 190 }}>
                          <div
                            className="progress rounded-pill"
                            style={{ height: 10, backgroundColor: '#eaf3f1' }}
                          >
                            <div
                              className="progress-bar rounded-pill"
                              style={{
                                width: `${doc.occupancyPercent}%`,
                                background: 'linear-gradient(90deg, #2a9d8f 0%, #5eb08b 100%)',
                              }}
                            />
                          </div>
                        </td>
                        <td className="fw-semibold small">
                          {doc.bookedOrFinished}/{doc.totalSlots} ({doc.occupancyPercent}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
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
            iconSrc="/img/history-icon.png"
            label={t('supportStaff')}
            to="/admin/support-staff"
            colClass="col-md-4 col-sm-6"
          />
          <ServiceCard
            iconSrc="/img/calendar-icon.png"
            label={t('medicalStaff')}
            to="/admin/medical-staff"
            colClass="col-md-4 col-sm-6"
          />
          <ServiceCard
            iconSrc="/img/authorized-icon.png"
            label={t('registerStaff')}
            to="/admin/register-staff"
            colClass="col-md-4 col-sm-6"
          />
          <ServiceCard
            iconSrc="/img/document-icon.png"
            label={t('requestsManagement')}
            to="/admin/requests"
            colClass="col-md-4 col-sm-6"
          />
          <ServiceCard
            iconSrc="/img/scheduled-icon.png"
            label={t('catalogsManagement')}
            to="/admin/catalogs"
            colClass="col-md-4 col-sm-6"
          />
          <ServiceCard
            iconSrc="/img/authorized-icon.png"
            label={t('auditLogsLink')}
            to="/admin/audit"
            colClass="col-md-4 col-sm-6"
          />
        </div>
      </section>
    </div>
  );
}
