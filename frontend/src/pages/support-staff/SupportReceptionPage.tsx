import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppointmentCard } from '../../components/common/AppointmentCard';
import { AppointmentDetailModal } from '../../components/common/AppointmentDetailModal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { supportStaffService } from '../../services/supportStaffService';
import type { AppointmentDto, ReceptionDayResponse } from '../../types/appointment';
import type { AppointmentStatus } from '../../types/common';

type StatusFilter = 'ALL' | AppointmentStatus;

export function SupportReceptionPage() {
  const { t, translateDynamic } = useLanguage();

  const [data, setData] = useState<ReceptionDayResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [noShowTarget, setNoShowTarget] = useState<AppointmentDto | null>(null);
  const [detailAppointment, setDetailAppointment] = useState<AppointmentDto | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadReception = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await supportStaffService.getTodayReceptionAppointments();
      setData(res);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadReception();
  }, [loadReception]);

  const handleCheckIn = async (appointmentId: number) => {
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await supportStaffService.checkInAppointment(appointmentId);
      setSuccess(t('checkInDoneSuccess'));
      await loadReception();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmNoShow = async () => {
    if (!noShowTarget) return;
    setError(null);
    setSubmitting(true);
    try {
      await supportStaffService.markNoShow(noShowTarget.id);
      setNoShowTarget(null);
      setSuccess(t('noShowMarkedSuccess'));
      await loadReception();
    } catch (err) {
      setNoShowTarget(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    const q = searchTerm.trim().toLowerCase();
    return data.appointments.filter((appt) => {
      if (statusFilter !== 'ALL' && appt.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const patientText = appt.patient
        ? `${appt.patient.firstName} ${appt.patient.lastName} ${appt.patient.documentNumber}`.toLowerCase()
        : '';
      const doctorText = `${appt.doctor.firstName} ${appt.doctor.lastName} ${appt.doctor.documentNumber}`.toLowerCase();
      return patientText.includes(q) || doctorText.includes(q);
    });
  }, [data, searchTerm, statusFilter]);

  if (loading || !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="mb-0">{t('receptionTitle')}</h1>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <div className="d-flex flex-wrap gap-2 mb-3">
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

      <div className="row g-2 mb-3">
        <div className="col-md-7">
          <input
            type="search"
            className="form-control"
            placeholder={t('searchDoctorOrPatient')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="col-md-5">
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          >
            <option value="ALL">{t('allStatuses')}</option>
            <option value="SCHEDULED">{t('appointment.status.SCHEDULED')}</option>
            <option value="CHECKED_IN">{t('appointment.status.CHECKED_IN')}</option>
            <option value="IN_PROGRESS">{t('appointment.status.IN_PROGRESS')}</option>
            <option value="FINISHED">{t('appointment.status.FINISHED')}</option>
            <option value="NO_SHOW">{t('appointment.status.NO_SHOW')}</option>
          </select>
        </div>
      </div>

      <hr />

      {filteredAppointments.length === 0 ? (
        <EmptyState message={t('noAppointments')} />
      ) : (
        <div className="row g-3">
          {filteredAppointments.map((appt) => (
            <div className="col-md-6 col-xl-4" key={appt.id}>
              <AppointmentCard
                appointment={appt}
                titlePrefix={t('appointmentFor')}
                showPatient
                compact
                actions={
                  <div className="d-flex flex-wrap gap-2 w-100 justify-content-between align-items-center">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setDetailAppointment(appt)}
                    >
                      {t('moreDetails')}
                    </button>
                    <div className="d-flex gap-2 ms-auto">
                      {(appt.status === 'SCHEDULED' || appt.status === 'CHECKED_IN') && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={submitting}
                          onClick={() => setNoShowTarget(appt)}
                        >
                          {t('markNoShowButton')}
                        </button>
                      )}
                      {appt.status === 'SCHEDULED' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          disabled={submitting}
                          onClick={() => void handleCheckIn(appt.id)}
                        >
                          {t('checkInButton')}
                        </button>
                      )}
                    </div>
                  </div>
                }
              />
            </div>
          ))}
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
      <AppointmentDetailModal
        appointment={detailAppointment}
        patientProfilePath={
          detailAppointment?.patient
            ? `/support-staff/patients/${detailAppointment.patient.id}`
            : undefined
        }
        onClose={() => setDetailAppointment(null)}
      />
    </div>
  );
}
