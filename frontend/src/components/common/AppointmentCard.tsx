import type { ReactNode } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { AppointmentDto } from '../../types/appointment';
import type { AppointmentStatus } from '../../types/common';
import { formatDate, formatTime } from '../../utils/formatters';

interface AppointmentCardProps {
  appointment: AppointmentDto;
  titlePrefix?: string;
  showPatient?: boolean;
  compact?: boolean;
  highlighted?: boolean;
  topBanner?: ReactNode;
  actions?: ReactNode;
}

export const STATUS_BADGE_CLASS: Record<AppointmentStatus, string> = {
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

export function AppointmentCard({
  appointment,
  titlePrefix,
  showPatient = false,
  compact = false,
  highlighted = false,
  topBanner,
  actions,
}: AppointmentCardProps) {
  const { language, t, translateDynamic } = useLanguage();
  const specialtyKey = appointment.specialty ?? appointment.doctor.medicalSpecialty ?? 'GENERAL';
  const placeLabel =
    appointment.modality === 'TELEMEDICINE'
      ? t('modalityTelemedicine')
      : appointment.clinicLocation?.name ||
        translateDynamic(`appointment.place.${appointment.place}`, appointment.place);

  if (compact) {
    return (
      <div className={`card h-100 ms-hover-lift overflow-hidden ${highlighted ? 'ms-card-highlighted' : ''}`}>
        {topBanner && <div className="ms-card-top-banner">{topBanner}</div>}
        <div className="card-body p-3 d-flex flex-column">
          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
            <h6 className="card-title mb-0 fw-bold flex-grow-1" style={{ minWidth: 0 }}>
              {titlePrefix ?? t('appointmentFor')}
              {translateDynamic(`appointment.type.${specialtyKey}`, specialtyKey)}
            </h6>
            <span
              className={`badge flex-shrink-0 ${STATUS_BADGE_CLASS[appointment.status] ?? 'ms-pill-neutral'}`}
            >
              {translateDynamic(`appointment.status.${appointment.status}`, appointment.status)}
            </span>
          </div>

          <div className="d-flex flex-column gap-1 small text-muted mb-3">
            <div className="text-truncate">
              <i className="bi bi-calendar3 text-success me-1" />
              <strong className="text-dark">{t('date')}</strong>{' '}
              {formatDate(appointment.date, language)} &bull; {formatTime(appointment.time)}
            </div>
            <div className="text-truncate">
              <i className="bi bi-person-badge text-success me-1" />
              {showPatient && appointment.patient ? (
                <>
                  <strong className="text-dark">{t('patient')}</strong>{' '}
                  {appointment.patient.firstName} {appointment.patient.lastName}
                </>
              ) : (
                <>
                  <strong className="text-dark">{t('attendedBy')}</strong>{' '}
                  {appointment.doctor.firstName} {appointment.doctor.lastName}
                </>
              )}
            </div>
          </div>

          {actions && (
            <div className="mt-auto pt-2 border-top d-flex flex-wrap gap-2 justify-content-between align-items-center">
              {actions}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`card h-100 ms-hover-lift ${highlighted ? 'ms-card-highlighted' : ''}`}>
      {topBanner && <div className="ms-card-top-banner">{topBanner}</div>}
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
          <h5 className="card-title mb-0">
            {titlePrefix ?? t('appointmentFor')}
            {translateDynamic(`appointment.type.${specialtyKey}`, specialtyKey)}
          </h5>
          <div className="d-flex flex-wrap gap-1 justify-content-end flex-shrink-0">
            <span className={`badge ${STATUS_BADGE_CLASS[appointment.status] ?? 'ms-pill-neutral'}`}>
              {translateDynamic(`appointment.status.${appointment.status}`, appointment.status)}
            </span>
            <span
              className={`badge ${
                appointment.modality === 'TELEMEDICINE'
                  ? 'ms-pill-aqua-soft'
                  : 'ms-pill-neutral'
              }`}
            >
              <i
                className={`bi ${
                  appointment.modality === 'TELEMEDICINE' ? 'bi-camera-video' : 'bi-hospital'
                } me-1`}
              />
              {appointment.modality === 'TELEMEDICINE'
                ? t('modalityTelemedicine')
                : t('modalityInPerson')}
            </span>
          </div>
        </div>

        <div className="d-flex flex-column gap-1 small mb-3">
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-calendar3 text-success" />
            <span>
              <strong>{t('date')}</strong> {formatDate(appointment.date, language)}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-clock text-success" />
            <span>
              <strong>{t('time')}</strong> {formatTime(appointment.time)}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-geo-alt text-success" />
            <span>
              <strong>{t('place')}</strong> {placeLabel}
            </span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <i className="bi bi-person-badge text-success" />
            <span>
              {showPatient && appointment.patient ? (
                <>
                  <strong>{t('patient')}</strong> {appointment.patient.firstName}{' '}
                  {appointment.patient.lastName}
                </>
              ) : (
                <>
                  <strong>{t('attendedBy')}</strong> {appointment.doctor.firstName}{' '}
                  {appointment.doctor.lastName}
                </>
              )}
            </span>
          </div>
        </div>

        {actions && (
          <div className="mt-auto pt-2 border-top action-buttons d-flex flex-wrap gap-2 justify-content-between">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
