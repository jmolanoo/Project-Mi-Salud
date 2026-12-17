import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AfterVisitSummaryModal } from '../../components/common/AfterVisitSummaryModal';
import { AppointmentCard } from '../../components/common/AppointmentCard';
import { AppointmentDetailModal } from '../../components/common/AppointmentDetailModal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import type { AppointmentDto, WaitlistEntryDto } from '../../types/appointment';
import type { AppointmentSummaryDto } from '../../types/encounter';
import { formatDate, formatTime } from '../../utils/formatters';
import { downloadAppointmentIcs } from '../../utils/icsExport';

type TabKey = 'scheduled' | 'new' | 'history';

export function PatientAppointmentsPage() {
  const { language, t, translateDynamic } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>('scheduled');
  const [scheduled, setScheduled] = useState<AppointmentDto[]>([]);
  const [finished, setFinished] = useState<AppointmentDto[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [detailAppointment, setDetailAppointment] = useState<{
    item: AppointmentDto;
    recommendations: boolean;
  } | null>(null);
  const [avsSummary, setAvsSummary] = useState<AppointmentSummaryDto | null>(null);
  const [loadingAvsId, setLoadingAvsId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AppointmentDto | null>(null);

  const handleOpenFinishedSummary = async (appointment: AppointmentDto) => {
    setLoadingAvsId(appointment.id);
    try {
      const summary = await patientService.getAppointmentSummary(appointment.id);
      setAvsSummary(summary);
    } catch {
      setDetailAppointment({ item: appointment, recommendations: false });
    } finally {
      setLoadingAvsId(null);
    }
  };
  const [canceling, setCanceling] = useState(false);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] = useState<AppointmentDto | null>(null);
  const [rescheduleOptions, setRescheduleOptions] = useState<AppointmentDto[]>([]);
  const [selectedNewSlotId, setSelectedNewSlotId] = useState('');
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, wl] = await Promise.all([
        patientService.getAppointments(),
        patientService.getWaitlist(),
      ]);
      setScheduled(data.scheduledAppointments);
      setFinished(data.finishedAppointments);
      setWaitlist(wl.filter((w) => w.status === 'ACTIVE' || w.status === 'NOTIFIED'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    setError(null);
    try {
      await patientService.cancelAppointment(cancelTarget.id);
      setCancelTarget(null);
      await loadAppointments();
    } catch (err) {
      setCancelTarget(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setCanceling(false);
    }
  };

  const handleOpenReschedule = async (appointment: AppointmentDto) => {
    setRescheduleTarget(appointment);
    setRescheduleOptions([]);
    setSelectedNewSlotId('');
    setLoadingOptions(true);
    setError(null);
    try {
      const options = await patientService.getRescheduleOptions(appointment.id);
      const filtered = options.filter((opt) => opt.id !== appointment.id);
      setRescheduleOptions(filtered);
      if (filtered.length > 0) {
        setSelectedNewSlotId(String(filtered[0].id));
      }
    } catch (err) {
      setRescheduleTarget(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoadingOptions(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget || !selectedNewSlotId) return;
    setRescheduling(true);
    setError(null);
    try {
      await patientService.rescheduleAppointment(rescheduleTarget.id, Number(selectedNewSlotId));
      setRescheduleTarget(null);
      setSuccess(t('appointmentRescheduledSuccess'));
      await loadAppointments();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setRescheduling(false);
    }
  };

  const handleCancelWaitlist = async (waitlistId: number) => {
    setError(null);
    try {
      await patientService.cancelWaitlist(waitlistId);
      await loadAppointments();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-4 mb-5">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ul className="nav nav-pills" role="tablist">
        <li className="nav-item" role="presentation">
          <button
            type="button"
            className={`nav-link ${activeTab === 'scheduled' ? 'active' : ''}`}
            onClick={() => setActiveTab('scheduled')}
          >
            {t('yourScheduledAppointments')}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            type="button"
            className={`nav-link ${activeTab === 'new' ? 'active' : ''}`}
            onClick={() => setActiveTab('new')}
          >
            {t('scheduleAnAppointment')}
          </button>
        </li>
        <li className="nav-item" role="presentation">
          <button
            type="button"
            className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            {t('AppointmentsHistory')}
          </button>
        </li>
      </ul>

      <hr />

      {activeTab === 'scheduled' && (
        <div>
          {waitlist.length > 0 && (
            <div className="mb-4">
              <h4 className="mb-2">{t('myWaitlistTitle')}</h4>
              <div className="row g-2">
                {waitlist.map((entry) => (
                  <div className="col-md-6" key={entry.id}>
                    <div
                      className={`card ${
                        entry.status === 'NOTIFIED' ? 'border-success bg-light' : ''
                      }`}
                    >
                      <div className="card-body d-flex justify-content-between align-items-center gap-2">
                        <div>
                          <div className="d-flex align-items-center gap-2">
                            <strong>
                              {translateDynamic(`appointment.type.${entry.specialty}`, entry.specialty)}
                            </strong>
                            <span
                              className={`badge ${
                                entry.status === 'NOTIFIED' ? 'ms-pill-primary' : 'ms-pill-neutral'
                              }`}
                            >
                              {translateDynamic(`waitlist.status.${entry.status}`, entry.status)}
                            </span>
                          </div>
                          {entry.status === 'NOTIFIED' && (
                            <small className="text-success d-block mt-1">
                              {t('waitlistNotifiedBanner')}
                            </small>
                          )}
                        </div>
                        <div className="d-flex gap-2">
                          {entry.status === 'NOTIFIED' && (
                            <Link to="/patient/appointments/schedule" className="btn btn-sm btn-primary">
                              {t('scheduleNow')}
                            </Link>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => void handleCancelWaitlist(entry.id)}
                          >
                            {t('leaveWaitlist')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <hr />
            </div>
          )}

          <h2 className="mb-4">{t('scheduledMedicalAppointments')}</h2>
          {scheduled.length === 0 ? (
            <EmptyState message={t('noAppointments')} />
          ) : (
            <div className="row">
              {scheduled.map((appointment) => (
                <div className="col-md-6 mb-3" key={appointment.id}>
                  <AppointmentCard
                    appointment={appointment}
                    titlePrefix={t('appointmentFor')}
                    actions={
                      <div className="d-flex flex-wrap gap-2 w-100 justify-content-between">
                        <div className="d-flex gap-2">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() =>
                              setDetailAppointment({ item: appointment, recommendations: true })
                            }
                          >
                            {t('moreDetails')}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            title={t('downloadIcsCalendar')}
                            onClick={() =>
                              downloadAppointmentIcs(
                                appointment,
                                translateDynamic(
                                  `appointment.type.${appointment.specialty ?? appointment.doctor.medicalSpecialty ?? 'GENERAL'}`,
                                  appointment.specialty ?? 'GENERAL'
                                ),
                                appointment.clinicLocation?.name ||
                                  translateDynamic(`appointment.place.${appointment.place}`, appointment.place)
                              )
                            }
                          >
                            .ics
                          </button>
                        </div>
                        {appointment.status === 'SCHEDULED' && (
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={() => void handleOpenReschedule(appointment)}
                            >
                              {t('reschedule')}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={() => setCancelTarget(appointment)}
                            >
                              {t('cancel')}
                            </button>
                          </div>
                        )}
                      </div>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'new' && (
        <div className="mb-5">
          <h2 className="mb-4">{t('scheduleNewMedicalAppointment')}</h2>
          <div className="d-flex justify-content-center align-items-center flex-column mt-4">
            <div className="mt-3 text-center">
              <img
                src="/img/schedule-appointment-preview.png"
                alt="schedule"
                className="img-fluid"
                style={{ width: 400 }}
              />
              <div className="action-buttons d-flex justify-content-center align-items-center flex-column">
                <h5>{t('scheduleHere')}</h5>
                <Link to="/patient/appointments/schedule" className="btn btn-primary mt-3">
                  {t('scheduleNewMedicalAppointmentButton')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div>
          <h2 className="mb-4">{t('yourAppointmentsHistory')}</h2>
          {finished.length === 0 ? (
            <EmptyState message={t('noAppointmentsHistory')} />
          ) : (
            <div className="row">
              {finished.map((appointment) => (
                <div className="col-md-6 mb-3" key={appointment.id}>
                  <AppointmentCard
                    appointment={appointment}
                    titlePrefix={t('appointmentOf')}
                    actions={
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={loadingAvsId === appointment.id}
                        onClick={() => void handleOpenFinishedSummary(appointment)}
                      >
                        {loadingAvsId === appointment.id ? t('loading') : t('afterVisitSummary')}
                      </button>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <AppointmentDetailModal
        appointment={detailAppointment?.item ?? null}
        showRecommendations={detailAppointment?.recommendations ?? false}
        onClose={() => setDetailAppointment(null)}
      />

      <AfterVisitSummaryModal summary={avsSummary} onClose={() => setAvsSummary(null)} />

      <ConfirmModal
        show={Boolean(cancelTarget)}
        title={t('confirmCancel')}
        confirmLabel={t('confirm')}
        confirmVariant="danger"
        submitting={canceling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
      >
        {cancelTarget && (
          <>
            <p>
              <strong>{t('date')}</strong> {formatDate(cancelTarget.date, language)}
            </p>
            <p>
              <strong>{t('time')}</strong> {formatTime(cancelTarget.time)}
            </p>
            <p>
              <strong>{t('place')}</strong>{' '}
              {translateDynamic(`appointment.place.${cancelTarget.place}`, cancelTarget.place)}
            </p>
            <p>
              <strong>{t('attendedBy')}</strong> {cancelTarget.doctor.firstName}{' '}
              {cancelTarget.doctor.lastName}
            </p>
            <strong>{t('cancelAppointment')}</strong>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(rescheduleTarget)}
        title={t('rescheduleAppointment')}
        confirmLabel={t('confirm')}
        submitting={rescheduling || loadingOptions || rescheduleOptions.length === 0}
        onCancel={() => setRescheduleTarget(null)}
        onConfirm={() => void handleConfirmReschedule()}
      >
        {loadingOptions ? (
          <p className="mb-0">{t('loading')}</p>
        ) : rescheduleOptions.length === 0 ? (
          <div className="alert alert-info mb-0">{t('noAvailableAppointments')}</div>
        ) : (
          <div className="mb-2">
            <label htmlFor="rescheduleSlotSelect" className="form-label">
              {t('selectNewAppointment')}
            </label>
            <select
              id="rescheduleSlotSelect"
              className="form-select"
              value={selectedNewSlotId}
              onChange={(e) => setSelectedNewSlotId(e.target.value)}
            >
              {rescheduleOptions.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {formatDate(slot.date, language)} {formatTime(slot.time)} - {slot.doctor.firstName}{' '}
                  {slot.doctor.lastName}
                </option>
              ))}
            </select>
          </div>
        )}
      </ConfirmModal>
    </div>
  );
}
