import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import type { AppointmentDto } from '../../types/appointment';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';
import { STATUS_BADGE_CLASS } from './AppointmentCard';

interface AppointmentDetailModalProps {
  appointment: AppointmentDto | null;
  showRecommendations?: boolean;
  patientProfilePath?: string;
  onClose: () => void;
}

export function AppointmentDetailModal({
  appointment,
  showRecommendations = false,
  patientProfilePath,
  onClose,
}: AppointmentDetailModalProps) {
  const { language, t, translateDynamic } = useLanguage();

  useEffect(() => {
    if (!appointment) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [appointment, onClose]);

  if (!appointment) {
    return null;
  }

  const specialtyKey = appointment.specialty ?? appointment.doctor.medicalSpecialty ?? 'GENERAL';
  const placeLabel = appointment.clinicLocation
    ? `${appointment.clinicLocation.name} (${appointment.clinicLocation.address})`
    : translateDynamic(`appointment.place.${appointment.place}`, appointment.place);

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header gap-2">
            <h5 className="modal-title mb-0">{t('appointmentDetails')}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          <div className="modal-body">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h6 className="mb-0 fw-bold">
                {t('appointmentFor')}
                {translateDynamic(`appointment.type.${specialtyKey}`, specialtyKey)}
              </h6>
              <div className="d-flex flex-wrap gap-1">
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

            <p className="mb-2">
              <strong>{t('date')}</strong> {formatDate(appointment.date, language)}
            </p>
            <p className="mb-2">
              <strong>{t('time')}</strong> {formatTime(appointment.time)}
            </p>
            <p className="mb-2">
              <strong>{t('modalityLabel')}</strong>{' '}
              {appointment.modality === 'TELEMEDICINE'
                ? t('modalityTelemedicine')
                : t('modalityInPerson')}
            </p>
            <p className="mb-2">
              <strong>{t('place')}</strong> {placeLabel}
            </p>
            <p className="mb-2">
              <strong>{t('attendedBy')}</strong> {appointment.doctor.firstName}{' '}
              {appointment.doctor.lastName}
            </p>
            {appointment.patient && (
              <>
                <p className="mb-2">
                  <strong>{t('patient')}</strong> {appointment.patient.firstName}{' '}
                  {appointment.patient.lastName}
                </p>
                <p className="mb-2">
                  <strong>{t('documentLabel')}</strong> {appointment.patient.documentNumber}
                </p>
              </>
            )}
            {appointment.checkedInAt && (
              <p className="mb-2">
                <strong>{t('waitingRoomHighlight')}:</strong>{' '}
                {formatDateTime(appointment.checkedInAt, language)}
              </p>
            )}
            {appointment.orderId && (
              <p className="mb-2">
                <strong>{t('orderId')}</strong> #{appointment.orderId}
              </p>
            )}
            {showRecommendations && (
              <>
                <hr />
                <h6>{t('recomendations')}</h6>
                <ul className="mb-0">
                  <li>{t('recomendation1')}</li>
                  <li>{t('recomendation2')}</li>
                </ul>
              </>
            )}
          </div>
          <div className="modal-footer d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              {patientProfilePath && appointment.patient && (
                <Link to={patientProfilePath} className="btn btn-outline-primary" onClick={onClose}>
                  <i className="bi bi-person-vcard me-1" />
                  {t('viewPatientInfo')}
                </Link>
              )}
            </div>
            <button type="button" className="btn btn-secondary ms-auto" onClick={onClose}>
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
