import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppointmentDetailModal } from '../../components/common/AppointmentDetailModal';
import { ServiceCard } from '../../components/common/ServiceCard';
import { WelcomeBanner } from '../../components/common/WelcomeBanner';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService } from '../../services/dashboardService';
import type { AppointmentDto } from '../../types/appointment';
import type { PatientDashboardDto } from '../../types/dashboard';
import { formatDate, formatTime } from '../../utils/formatters';

export function PatientDashboardPage() {
  const { user } = useAuth();
  const { language, t, translateDynamic } = useLanguage();
  const [data, setData] = useState<PatientDashboardDto | null>(null);
  const [detailAppointment, setDetailAppointment] = useState<AppointmentDto | null>(null);

  useEffect(() => {
    let active = true;
    dashboardService
      .getPatientDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {
        // non-blocking dashboard widgets
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="container-fluid px-lg-3 mb-5">
      <div className="row g-4 align-items-start">
        {/* Main Bento Column */}
        <div className="col-xl-8">
          <WelcomeBanner
            firstName={user?.firstName ?? ''}
            message={t('welcome')}
            imageSrc="/img/patient-home-preview.png"
            imageAlt="Patient portal"
          />

          {data && (
            <div className="mt-4 d-flex flex-column gap-4">
              {/* Next Appointment + KPI 2x2 Grid */}
              <div className="row g-3">
                <div className="col-lg-6">
                  <div className="card ms-featured-card h-100 ms-animate-fade-up ms-stagger-1">
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <span className="d-flex align-items-center gap-2">
                        <i className="bi bi-calendar-heart text-success" />
                        {t('nextAppointmentWidget')}
                      </span>
                      {data.nextAppointment && (
                        <span
                          className={`badge ${
                            data.nextAppointment.modality === 'TELEMEDICINE'
                              ? 'ms-pill-aqua-soft'
                              : 'ms-pill-primary'
                          }`}
                        >
                          {data.nextAppointment.modality === 'TELEMEDICINE'
                            ? t('modalityTelemedicine')
                            : t('modalityInPerson')}
                        </span>
                      )}
                    </div>
                    <div className="card-body d-flex flex-column justify-content-between">
                      {data.nextAppointment ? (
                        <>
                          <div>
                            <h5 className="mb-3 fw-bold">
                              {translateDynamic(
                                `appointment.type.${data.nextAppointment.specialty ?? data.nextAppointment.doctor.medicalSpecialty ?? 'GENERAL'}`,
                                data.nextAppointment.specialty ?? 'GENERAL'
                              )}
                            </h5>
                            <div className="d-flex flex-column gap-2 small mb-3">
                              <div>
                                <i className="bi bi-calendar3 text-success me-2" />
                                <strong>{t('date')}</strong>{' '}
                                {formatDate(data.nextAppointment.date, language)} &bull;{' '}
                                <strong>{t('time')}</strong>{' '}
                                {formatTime(data.nextAppointment.time)}
                              </div>
                              <div>
                                <i className="bi bi-person-badge text-success me-2" />
                                <strong>{t('attendedBy')}</strong>{' '}
                                {data.nextAppointment.doctor.firstName}{' '}
                                {data.nextAppointment.doctor.lastName}
                              </div>
                              <div>
                                <i className="bi bi-geo-alt text-success me-2" />
                                <strong>{t('place')}</strong>{' '}
                                {data.nextAppointment.clinicLocation?.name ||
                                  translateDynamic(
                                    `appointment.place.${data.nextAppointment.place}`,
                                    data.nextAppointment.place
                                  )}
                              </div>
                            </div>
                          </div>
                          <div className="d-flex flex-wrap gap-2">
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => setDetailAppointment(data.nextAppointment)}
                            >
                              {t('moreDetails')}
                            </button>
                            <Link to="/patient/appointments" className="btn btn-secondary btn-sm">
                              {t('viewAllAppointments')}
                              <i className="bi bi-arrow-right ms-1" />
                            </Link>
                          </div>
                        </>
                      ) : (
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 py-2">
                          <span className="text-muted">{t('noUpcomingAppointmentWidget')}</span>
                          <Link
                            to="/patient/appointments/schedule"
                            className="btn btn-primary btn-sm"
                          >
                            <i className="bi bi-plus-lg me-1" />
                            {t('scheduleNow')}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="col-lg-6">
                  <div className="card h-100 ms-animate-fade-up ms-stagger-2">
                    <div className="card-header d-flex align-items-center gap-2">
                      <i className="bi bi-lightning-charge text-success" />
                      <span>{t('pendingActionsWidget')}</span>
                    </div>
                    <div className="card-body">
                      <div className="row g-2 h-100">
                        <div className="col-6">
                          <Link
                            to="/patient/authorizations"
                            className="text-decoration-none d-block h-100"
                          >
                            <div className="ms-kpi-tile">
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="ms-kpi-icon ms-kpi-icon--sky">
                                  <i className="bi bi-shield-check" />
                                </span>
                                <span className="ms-kpi-value">{data.pendingOrdersCount}</span>
                              </div>
                              <span className="ms-kpi-label">{t('pendingOrdersMetric')}</span>
                            </div>
                          </Link>
                        </div>
                        <div className="col-6">
                          <Link
                            to="/patient/medicines"
                            className="text-decoration-none d-block h-100"
                          >
                            <div className="ms-kpi-tile ms-kpi-tile--accent">
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="ms-kpi-icon ms-kpi-icon--mint">
                                  <i className="bi bi-capsule" />
                                </span>
                                <span className="ms-kpi-value">
                                  {data.authorizedMedicationsCount + data.inDeliveryMedicationsCount}
                                </span>
                              </div>
                              <span className="ms-kpi-label">{t('authorizedMedsMetric')}</span>
                            </div>
                          </Link>
                        </div>
                        <div className="col-6">
                          <Link
                            to="/patient/results"
                            className="text-decoration-none d-block h-100"
                          >
                            <div className="ms-kpi-tile">
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="ms-kpi-icon ms-kpi-icon--slate">
                                  <i className="bi bi-file-earmark-medical" />
                                </span>
                                <span className="ms-kpi-value">{data.totalDocumentsCount}</span>
                              </div>
                              <span className="ms-kpi-label">{t('documentsMetric')}</span>
                            </div>
                          </Link>
                        </div>
                        <div className="col-6">
                          <Link
                            to="/patient/appointments"
                            className="text-decoration-none d-block h-100"
                          >
                            <div className="ms-kpi-tile">
                              <div className="d-flex justify-content-between align-items-center mb-2">
                                <span className="ms-kpi-icon ms-kpi-icon--amber">
                                  <i className="bi bi-hourglass-split" />
                                </span>
                                <span className="ms-kpi-value">
                                  {data.notifiedWaitlistCount > 0
                                    ? data.notifiedWaitlistCount
                                    : data.activeWaitlistCount}
                                </span>
                              </div>
                              <span className="ms-kpi-label">{t('waitlistMetric')}</span>
                            </div>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Featured Services Bento */}
          <section className="services mt-4 ms-animate-fade-up ms-stagger-3">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="mb-0">{t('featuredServices')}</h2>
            </div>
            <div className="row g-3">
              <ServiceCard
                iconSrc="/img/calendar-icon.png"
                label={t('services.service1')}
                to="/patient/appointments"
                colClass="col-md-6"
              />
              <ServiceCard
                iconSrc="/img/authorized-icon.png"
                label={t('services.service3')}
                to="/patient/authorizations"
                colClass="col-md-6"
              />
              <ServiceCard
                iconSrc="/img/document-icon.png"
                label={t('services.service4')}
                to="/patient/results"
                colClass="col-md-6"
              />
              <ServiceCard
                iconSrc="/img/medicines-icon.png"
                label={t('services.service6')}
                to="/patient/medicines"
                colClass="col-md-6"
              />
            </div>
          </section>
        </div>

        {/* Right Clinical Snapshot Panel (MedBoard / Mockup 2 inspired) */}
        <aside className="col-xl-4">
          <div className="ms-snapshot-card ms-animate-fade-up ms-stagger-2">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h5 className="mb-0 fw-bold">{t('clinicalSnapshotTitle')}</h5>
              <Link to="/profile" className="btn btn-sm btn-secondary rounded-pill">
                <i className="bi bi-pencil-square me-1" />
                {t('profile')}
              </Link>
            </div>

            <div className="text-center mb-4">
              <img
                src={user?.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
                alt={user?.firstName ?? 'Patient'}
                className="ms-snapshot-avatar mb-2"
              />
              <h5 className="mb-0 fw-bold">
                {user?.firstName} {user?.lastName}
              </h5>
              <small className="text-muted">{user?.email}</small>
            </div>

            <div className="ms-vital-strip mb-3">
              <div className="ms-vital-strip-item px-1">
                <div className="small text-muted">{t('bloodTypeShort')}</div>
                <div className="fw-bold text-danger">{user?.bloodType || '-'}</div>
              </div>
              <div className="ms-vital-strip-item px-1">
                <div className="small text-muted">{t('ageShort')}</div>
                <div className="fw-bold">
                  {user?.age != null ? `${user.age} ${t('ageYearsShort')}` : '-'}
                </div>
              </div>
              <div className="ms-vital-strip-item px-1">
                <div className="small text-muted">{t('regimeShort')}</div>
                <div className="fw-bold text-success text-truncate">
                  {user?.insuranceRegime || '-'}
                </div>
              </div>
            </div>

            <div
              className={`p-3 rounded-4 mb-3 border ${
                user?.allergies ? 'bg-danger-subtle border-danger-subtle' : 'bg-light'
              }`}
            >
              <div className="small fw-bold mb-1 d-flex align-items-center gap-2">
                <i
                  className={`bi ${
                    user?.allergies
                      ? 'bi-exclamation-triangle-fill text-danger'
                      : 'bi-shield-check text-success'
                  }`}
                />
                {t('allergies')}
              </div>
              <div className="small text-muted">
                {user?.allergies || t('noAllergiesRecorded')}
              </div>
            </div>

            {user?.chronicConditions && (
              <div className="p-3 rounded-4 mb-3 bg-light border">
                <div className="small fw-bold mb-1">
                  <i className="bi bi-heart-pulse text-success me-2" />
                  {t('chronicConditions')}
                </div>
                <div className="small text-muted">{user.chronicConditions}</div>
              </div>
            )}

            <div className="d-grid gap-2 mt-3">
              <Link to="/patient/appointments/schedule" className="btn btn-primary">
                <i className="bi bi-calendar-plus me-2" />
                {t('scheduleNow')}
              </Link>
              <Link to="/messages" className="btn btn-outline-primary">
                <i className="bi bi-chat-dots me-2" />
                {t('secureMessagingLink')}
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <AppointmentDetailModal
        appointment={detailAppointment}
        showRecommendations
        onClose={() => setDetailAppointment(null)}
      />
    </div>
  );
}
