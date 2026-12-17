import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppointmentCard } from '../../components/common/AppointmentCard';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { medicalStaffService } from '../../services/medicalStaffService';
import type { AppointmentDto, DayAppointmentsResponse } from '../../types/appointment';
import { formatDateTime } from '../../utils/formatters';

export function DayAppointmentsPage() {
  const { language, t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [data, setData] = useState<DayAppointmentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<AppointmentDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadDay = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await medicalStaffService.getTodayAppointments();
      setData(res);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  const handleStartAndAttend = async (appointment: AppointmentDto) => {
    setError(null);
    setSubmitting(true);
    try {
      if (appointment.status === 'SCHEDULED' || appointment.status === 'CHECKED_IN') {
        await medicalStaffService.startAppointment(appointment.id);
      }
      navigate(`/medical-staff/appointments/${appointment.id}/attend`);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmNoShow = async () => {
    if (!noShowTarget) return;
    setSubmitting(true);
    setError(null);
    try {
      await medicalStaffService.markNoShow(noShowTarget.id);
      setNoShowTarget(null);
      setSuccess(t('noShowMarkedSuccess'));
      await loadDay();
    } catch (err) {
      setNoShowTarget(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />
      <h1 className="mb-3">{t('appointmentsForToday')}</h1>
      <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
        <span className="badge rounded-pill ms-pill-primary fs-6">
          {t('dayAppointmentsCountLabel')} {data.scheduledCount}
        </span>
        <span className="badge rounded-pill ms-pill-primary fs-6">
          {t('checkedInLabel')} {data.checkedInCount}
        </span>
        <span className="badge rounded-pill ms-pill-aqua-soft fs-6">
          {t('inProgressLabel')} {data.inProgressCount}
        </span>
        <span className="badge rounded-pill ms-pill-danger-soft fs-6">
          {t('appointmentsCompletedLabel')} {data.completedCount}
        </span>
        <span className="badge rounded-pill ms-pill-danger fs-6">
          {t('noShowLabel')} {data.noShowCount}
        </span>
      </div>
      <hr />
      {data.appointments.length === 0 ? (
        <EmptyState message={t('noAppointments')} />
      ) : (
        <div className="row d-flex g-3">
          {data.appointments.map((appointment) => {
            const canAttend =
              appointment.status === 'SCHEDULED' ||
              appointment.status === 'CHECKED_IN' ||
              appointment.status === 'IN_PROGRESS';
            const canMarkNoShow =
              appointment.status === 'SCHEDULED' || appointment.status === 'CHECKED_IN';

            return (
              <div className="col-md-6 mb-3" key={appointment.id}>
                <AppointmentCard
                  appointment={appointment}
                  titlePrefix={t('appointmentFor')}
                  showPatient
                  highlighted={appointment.status === 'CHECKED_IN'}
                  topBanner={
                    appointment.status === 'CHECKED_IN' && appointment.checkedInAt ? (
                      <>
                        <i className="bi bi-clock-history" />
                        <span>
                          {t('waitingRoomHighlight')}{' '}
                          {formatDateTime(appointment.checkedInAt, language)}
                        </span>
                      </>
                    ) : undefined
                  }
                  actions={
                    <div className="d-flex flex-wrap gap-2 w-100 justify-content-end">
                      {canMarkNoShow && (
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          disabled={submitting}
                          onClick={() => setNoShowTarget(appointment)}
                        >
                          {t('markNoShowButton')}
                        </button>
                      )}
                      {canAttend ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          disabled={submitting}
                          onClick={() => void handleStartAndAttend(appointment)}
                        >
                          {appointment.status === 'IN_PROGRESS'
                            ? t('attend')
                            : t('startConsultation')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-secondary"
                          onClick={() => navigate(`/medical-staff/appointments/${appointment.id}/attend`)}
                        >
                          {t('moreDetails')}
                        </button>
                      )}
                    </div>
                  }
                />
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        show={!!noShowTarget}
        title={t('noShowConfirmTitle')}
        confirmLabel={t('markNoShowButton')}
        confirmVariant="danger"
        submitting={submitting}
        onConfirm={() => void handleConfirmNoShow()}
        onCancel={() => setNoShowTarget(null)}
      >
        <p className="mb-0">{t('noShowConfirmMessage')}</p>
      </ConfirmModal>
    </div>
  );
}
