import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppointmentDetailModal } from '../../components/common/AppointmentDetailModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { medicalStaffService } from '../../services/medicalStaffService';
import type {
  AppointmentDto,
  DoctorCalendarResponse,
  ScheduleBlockDto,
} from '../../types/appointment';
import type { AppointmentStatus, ScheduleBlockStatus, ScheduleBlockType } from '../../types/common';
import { formatDate, formatTime } from '../../utils/formatters';

type MainTab = 'calendar' | 'blocks';
type ViewMode = 'week' | 'day';

const STATUS_BADGE: Record<AppointmentStatus, string> = {
  AVAILABLE: 'ms-pill-neutral',
  SCHEDULED: 'ms-pill-primary',
  CHECKED_IN: 'ms-pill-primary',
  IN_PROGRESS: 'ms-pill-aqua-soft',
  FINISHED: 'ms-pill-danger-soft',
  NO_SHOW: 'ms-pill-danger',
  CANCELED: 'ms-pill-danger',
  EXPIRED: 'ms-pill-danger-soft',
  BLOCKED: 'ms-pill-danger',
};

const BLOCK_BADGE: Record<ScheduleBlockStatus, string> = {
  PENDING: 'ms-pill-aqua-soft',
  APPROVED: 'ms-pill-primary',
  REJECTED: 'ms-pill-danger',
  CANCELED: 'ms-pill-danger-soft',
};

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return toIsoDate(dt);
}

export function AllAppointmentsPage() {
  const { language, t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<MainTab>('calendar');
  const [viewMode, setViewMode] = useState<ViewMode>('week');
  const [anchorDate, setAnchorDate] = useState<string>(() => toIsoDate(new Date()));

  const [calendar, setCalendar] = useState<DoctorCalendarResponse | null>(null);
  const [blocks, setBlocks] = useState<ScheduleBlockDto[]>([]);
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentDto | null>(null);

  // Schedule block request form
  const [blockType, setBlockType] = useState<ScheduleBlockType>('CONFERENCE');
  const [startDate, setStartDate] = useState<string>(() => addDays(toIsoDate(new Date()), 2));
  const [endDate, setEndDate] = useState<string>(() => addDays(toIsoDate(new Date()), 2));
  const [startTime, setStartTime] = useState<string>('');
  const [endTime, setEndTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const rangeStart = anchorDate;
  const rangeEnd = viewMode === 'week' ? addDays(anchorDate, 6) : anchorDate;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cal, blk] = await Promise.all([
        medicalStaffService.getCalendar(rangeStart, rangeEnd),
        medicalStaffService.getScheduleBlocks(),
      ]);
      setCalendar(cal);
      setBlocks(blk);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [rangeStart, rangeEnd, t, translateDynamic]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const calendarDays = useMemo(() => {
    const days: string[] = [];
    const total = viewMode === 'week' ? 7 : 1;
    for (let i = 0; i < total; i++) {
      days.push(addDays(rangeStart, i));
    }
    return days;
  }, [rangeStart, viewMode]);

  const handleRequestBlock = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await medicalStaffService.createScheduleBlock({
        blockType,
        startDate,
        endDate,
        startTime: startTime || null,
        endTime: endTime || null,
        reason,
      });
      setReason('');
      setStartTime('');
      setEndTime('');
      setSuccess(t('blockRequestedSuccess'));
      await loadData();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBlock = async (blockId: number) => {
    setError(null);
    try {
      await medicalStaffService.cancelScheduleBlock(blockId);
      await loadData();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  if (loading && !calendar) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="mb-0">{t('allAppointments')}</h1>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveTab('calendar')}
          >
            {t('clinicalCalendarTab')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'blocks' ? 'active' : ''}`}
            onClick={() => setActiveTab('blocks')}
          >
            {t('scheduleBlocksTab')}
          </button>
        </li>
      </ul>

      {activeTab === 'calendar' && calendar && (
        <div>
          <div className="card mb-3">
            <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="btn-group">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setAnchorDate(addDays(anchorDate, viewMode === 'week' ? -7 : -1))}
                >
                  {t('previousLabel')}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-primary"
                  onClick={() => setAnchorDate(toIsoDate(new Date()))}
                >
                  {t('todayLabel')}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setAnchorDate(addDays(anchorDate, viewMode === 'week' ? 7 : 1))}
                >
                  {t('nextLabel')}
                </button>
              </div>

              <strong>
                {formatDate(rangeStart, language)}
                {viewMode === 'week' ? ` — ${formatDate(rangeEnd, language)}` : ''}
              </strong>

              <div className="btn-group">
                <button
                  type="button"
                  className={`btn ${viewMode === 'day' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setViewMode('day')}
                >
                  {t('viewDay')}
                </button>
                <button
                  type="button"
                  className={`btn ${viewMode === 'week' ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setViewMode('week')}
                >
                  {t('viewWeek')}
                </button>
              </div>
            </div>
          </div>

          <div className="row g-3">
            {calendarDays.map((dayStr) => {
              const dayAppointments = calendar.appointments.filter((a) => a.date === dayStr);
              const dayBlocks = calendar.blocks.filter(
                (b) => b.status === 'APPROVED' && b.startDate <= dayStr && b.endDate >= dayStr
              );

              return (
                <div className={viewMode === 'week' ? 'col-lg-4 col-md-6' : 'col-12'} key={dayStr}>
                  <div className="card h-100">
                    <div className="card-header d-flex justify-content-between align-items-center">
                      <strong>{formatDate(dayStr, language)}</strong>
                      <span className="badge ms-pill-neutral">{dayAppointments.length}</span>
                    </div>
                    <div className="card-body">
                      {dayBlocks.map((b) => (
                        <div className="alert alert-light border py-1 px-2 small mb-2" key={b.id}>
                          <strong>{translateDynamic(`block.type.${b.blockType}`, b.blockType)}</strong>
                          {b.startTime && b.endTime
                            ? ` (${formatTime(b.startTime)} - ${formatTime(b.endTime)})`
                            : ` (${t('fullDayLabel')})`}
                          : {b.reason}
                        </div>
                      ))}

                      {dayAppointments.length === 0 ? (
                        <small className="text-muted">{t('noAppointments')}</small>
                      ) : (
                        <div className="d-flex flex-column gap-2">
                          {dayAppointments.map((appt) => (
                            <button
                              type="button"
                              key={appt.id}
                              onClick={() => setSelectedAppointment(appt)}
                              className="btn btn-light border text-start p-2"
                            >
                              <div className="d-flex justify-content-between align-items-center gap-2">
                                <strong>{formatTime(appt.time)}</strong>
                                <span
                                  className={`badge ${STATUS_BADGE[appt.status] ?? 'ms-pill-neutral'}`}
                                >
                                  {translateDynamic(`appointment.status.${appt.status}`, appt.status)}
                                </span>
                              </div>
                              <div className="small mt-1">
                                {appt.patient
                                  ? `${appt.patient.firstName} ${appt.patient.lastName}`
                                  : translateDynamic(`appointment.status.${appt.status}`, appt.status)}
                              </div>
                              <div className="d-flex justify-content-between align-items-center mt-1">
                                <small className="text-muted">
                                  {appt.modality === 'TELEMEDICINE'
                                    ? t('modalityTelemedicine')
                                    : appt.clinicLocation?.name ||
                                      translateDynamic(`appointment.place.${appt.place}`, appt.place)}
                                </small>
                                {(appt.status === 'SCHEDULED' ||
                                  appt.status === 'CHECKED_IN' ||
                                  appt.status === 'IN_PROGRESS') && (
                                  <span
                                    role="button"
                                    className="badge ms-pill-primary"
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      navigate(`/medical-staff/appointments/${appt.id}/attend`);
                                    }}
                                  >
                                    {t('attend')}
                                  </span>
                                )}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'blocks' && (
        <div className="row g-4">
          <div className="col-lg-5">
            <div className="card">
              <div className="card-header">
                <strong>{t('requestScheduleBlockTitle')}</strong>
              </div>
              <div className="card-body">
                <form onSubmit={handleRequestBlock}>
                  <div className="mb-3">
                    <label className="form-label">{t('blockTypeLabel')}</label>
                    <select
                      className="form-select"
                      value={blockType}
                      onChange={(e) => setBlockType(e.target.value as ScheduleBlockType)}
                    >
                      <option value="CONFERENCE">{t('block.type.CONFERENCE')}</option>
                      <option value="VACATION">{t('block.type.VACATION')}</option>
                      <option value="SICK_LEAVE">{t('block.type.SICK_LEAVE')}</option>
                      <option value="PERSONAL">{t('block.type.PERSONAL')}</option>
                    </select>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label">{t('startDateLabel')}</label>
                      <input
                        type="date"
                        className="form-control"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label">{t('endDateLabel')}</label>
                      <input
                        type="date"
                        className="form-control"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="row g-2 mb-3">
                    <div className="col-6">
                      <label className="form-label">{t('startTimeOptional')}</label>
                      <input
                        type="time"
                        className="form-control"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label">{t('endTimeOptional')}</label>
                      <input
                        type="time"
                        className="form-control"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label">{t('reasonLabel')}</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={500}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                    {submitting ? t('loading') : t('submitBlockRequest')}
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-lg-7">
            <h4 className="mb-3">{t('scheduleBlocksTab')}</h4>
            {blocks.length === 0 ? (
              <EmptyState message={t('noAppointments')} />
            ) : (
              <div className="d-flex flex-column gap-3">
                {blocks.map((block) => (
                  <div className="card" key={block.id}>
                    <div className="card-body">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <h5 className="mb-1">
                            {translateDynamic(`block.type.${block.blockType}`, block.blockType)}
                          </h5>
                          <small className="text-muted">
                            {formatDate(block.startDate, language)} — {formatDate(block.endDate, language)}
                            {block.startTime && block.endTime
                              ? ` (${formatTime(block.startTime)} - ${formatTime(block.endTime)})`
                              : ` (${t('fullDayLabel')})`}
                          </small>
                        </div>
                        <span
                          className={`badge ${BLOCK_BADGE[block.status] ?? 'ms-pill-neutral'}`}
                        >
                          {translateDynamic(`block.status.${block.status}`, block.status)}
                        </span>
                      </div>
                      <p className="mt-2 mb-2">{block.reason}</p>
                      {block.affectedScheduledCount > 0 && (
                        <div className="alert alert-danger py-1 px-2 small mb-2">
                          {t('affectedAppointmentsWarning')} {block.affectedScheduledCount}
                        </div>
                      )}
                      {block.reviewNotes && (
                        <small className="text-muted d-block mb-2">{block.reviewNotes}</small>
                      )}
                      {block.status === 'PENDING' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => void handleCancelBlock(block.id)}
                        >
                          {t('cancel')}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <AppointmentDetailModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />
    </div>
  );
}
