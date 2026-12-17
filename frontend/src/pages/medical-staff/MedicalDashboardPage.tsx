import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DonutChartCard } from '../../components/common/DonutChartCard';
import { ServiceCard } from '../../components/common/ServiceCard';
import { WelcomeBanner } from '../../components/common/WelcomeBanner';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService } from '../../services/dashboardService';
import { medicalStaffService } from '../../services/medicalStaffService';
import type { MedicalDashboardDto } from '../../types/dashboard';
import { formatTime } from '../../utils/formatters';

export function MedicalDashboardPage() {
  const { user } = useAuth();
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState<MedicalDashboardDto | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    let active = true;
    dashboardService
      .getMedicalDashboard()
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

  const handleStartNext = async () => {
    if (!data?.nextPatientAppointment) return;
    const appt = data.nextPatientAppointment;
    setStarting(true);
    try {
      if (appt.status === 'SCHEDULED' || appt.status === 'CHECKED_IN') {
        await medicalStaffService.startAppointment(appt.id);
      }
      navigate(`/medical-staff/appointments/${appt.id}/attend`);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="container-fluid px-lg-3 mb-5">
      <WelcomeBanner
        firstName={user?.firstName ?? ''}
        message={t('welcomeDoctor')}
        imageSrc="/img/medical-home-preview.png"
        imageAlt="Medical portal"
      />

      {data && (
        <div className="row g-4 mt-2 align-items-stretch">
          <div className="col-lg-8 d-flex flex-column gap-3">
            {/* KPI Bento Row (Frijo.UIX / Mockup 1 inspired) */}
            <div className="row g-3">
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-1">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--sky">
                      <i className="bi bi-calendar2-event" />
                    </span>
                    <span className="ms-kpi-value">{data.todayScheduled}</span>
                  </div>
                  <span className="ms-kpi-label">{t('appointment.status.SCHEDULED')}</span>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-kpi-tile--accent ms-animate-fade-up ms-stagger-2">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--mint">
                      <i className="bi bi-person-check" />
                    </span>
                    <span className="ms-kpi-value">{data.todayCheckedIn}</span>
                  </div>
                  <span className="ms-kpi-label">{t('appointment.status.CHECKED_IN')}</span>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--amber">
                      <i className="bi bi-clipboard2-pulse" />
                    </span>
                    <span className="ms-kpi-value">{data.todayInProgress}</span>
                  </div>
                  <span className="ms-kpi-label">{t('appointment.status.IN_PROGRESS')}</span>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--slate">
                      <i className="bi bi-check2-circle" />
                    </span>
                    <span className="ms-kpi-value">{data.todayCompleted}</span>
                  </div>
                  <span className="ms-kpi-label">{t('appointment.status.FINISHED')}</span>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-5">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--coral">
                      <i className="bi bi-person-x" />
                    </span>
                    <span className="ms-kpi-value">{data.todayNoShow}</span>
                  </div>
                  <span className="ms-kpi-label">{t('appointment.status.NO_SHOW')}</span>
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="ms-kpi-tile ms-animate-fade-up ms-stagger-6">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="ms-kpi-icon ms-kpi-icon--mint">
                      <i className="bi bi-people" />
                    </span>
                    <span className="ms-kpi-value">{data.totalPatientsAttended}</span>
                  </div>
                  <span className="ms-kpi-label">{t('totalPatientsAttendedLabel')}</span>
                </div>
              </div>
            </div>

            {/* Highlighted Next Patient Card */}
            <div className="card ms-featured-card flex-grow-1 ms-animate-fade-up">
              <div className="card-header d-flex justify-content-between align-items-center">
                <span className="d-flex align-items-center gap-2">
                  <i className="bi bi-stethoscope text-success" />
                  {t('nextPatientWidget')}
                </span>
                {data.pendingBlocksCount > 0 && (
                  <Link
                    to="/medical-staff/all-appointments"
                    className="badge ms-pill-aqua-soft text-decoration-none"
                  >
                    {t('pendingBlocksLabel')}: {data.pendingBlocksCount}
                  </Link>
                )}
              </div>
              <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
                {data.nextPatientAppointment ? (
                  <>
                    <div className="d-flex align-items-center gap-3">
                      <img
                        src={
                          data.nextPatientAppointment.patient?.profilePicturePath ||
                          '/profile-pictures/profile-picture-default.png'
                        }
                        alt={data.nextPatientAppointment.patient?.firstName ?? 'Patient'}
                        className="rounded-circle border"
                        style={{ width: 54, height: 54, objectFit: 'cover' }}
                      />
                      <div>
                        <h5 className="mb-1 fw-bold">
                          {data.nextPatientAppointment.patient?.firstName}{' '}
                          {data.nextPatientAppointment.patient?.lastName}{' '}
                          <span className="badge ms-pill-neutral ms-1">
                            <i className="bi bi-clock me-1 text-success" />
                            {formatTime(data.nextPatientAppointment.time)}
                          </span>
                        </h5>
                        <small className="text-muted">
                          {translateDynamic(
                            `appointment.status.${data.nextPatientAppointment.status}`,
                            data.nextPatientAppointment.status
                          )}{' '}
                          &bull;{' '}
                          {data.nextPatientAppointment.modality === 'TELEMEDICINE'
                            ? t('modalityTelemedicine')
                            : data.nextPatientAppointment.clinicLocation?.name ||
                              translateDynamic(
                                `appointment.place.${data.nextPatientAppointment.place}`,
                                data.nextPatientAppointment.place
                              )}
                        </small>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={starting}
                      onClick={() => void handleStartNext()}
                    >
                      <i className="bi bi-play-fill me-1" />
                      {starting
                        ? t('loading')
                        : data.nextPatientAppointment.status === 'IN_PROGRESS'
                          ? t('attend')
                          : t('startConsultation')}
                    </button>
                  </>
                ) : (
                  <span className="text-muted">{t('noAppointments')}</span>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <DonutChartCard
              title={t('todayOverview')}
              totalLabel={t('totalPatientsAttendedLabel')}
              totalValue={data.totalPatientsAttended}
              segments={[
                {
                  label: t('appointment.status.SCHEDULED'),
                  value: data.todayScheduled,
                  color: '#2a9d8f',
                },
                {
                  label: t('appointment.status.CHECKED_IN'),
                  value: data.todayCheckedIn,
                  color: '#1f7a6f',
                },
                {
                  label: t('appointment.status.IN_PROGRESS'),
                  value: data.todayInProgress,
                  color: '#84cbb7',
                },
                {
                  label: t('appointment.status.FINISHED'),
                  value: data.todayCompleted,
                  color: '#cbd7d9',
                },
                {
                  label: t('appointment.status.NO_SHOW'),
                  value: data.todayNoShow,
                  color: '#d64545',
                },
              ]}
            />
          </div>
        </div>
      )}

      <section className="services mt-4 ms-animate-fade-up">
        <div className="d-flex align-items-center mb-3">
          <h2 className="mb-0">{t('featuredServices')}</h2>
        </div>
        <div className="row g-3">
          <ServiceCard
            iconSrc="/img/calendar-icon.png"
            label={t('keepYourAppointmentsToDay')}
            to="/medical-staff/day-appointments"
            colClass="col-md-4"
          />
          <ServiceCard
            iconSrc="/img/scheduled-icon.png"
            label={t('checkYourScheduledAppointments')}
            to="/medical-staff/all-appointments"
            colClass="col-md-4"
          />
          <ServiceCard
            iconSrc="/img/history-icon.png"
            label={t('controlYourPatients')}
            to="/medical-staff/patients"
            colClass="col-md-4"
          />
        </div>
      </section>
    </div>
  );
}
