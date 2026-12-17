import { useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { documentService } from '../../services/documentService';
import { fhirService } from '../../services/fhirService';
import { pdfService } from '../../services/pdfService';
import type { AppointmentSummaryDto } from '../../types/encounter';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';

interface AfterVisitSummaryModalProps {
  summary: AppointmentSummaryDto | null;
  onClose: () => void;
}

export function AfterVisitSummaryModal({ summary, onClose }: AfterVisitSummaryModalProps) {
  const { language, t, translateDynamic } = useLanguage();

  useEffect(() => {
    if (!summary) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [summary, onClose]);

  if (!summary) {
    return null;
  }

  const { appointment, encounter, orders, documents } = summary;
  const specialty = appointment.specialty ?? appointment.doctor.medicalSpecialty ?? 'GENERAL';

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={onClose}
    >
      <div className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{t('afterVisitSummary')}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          <div className="modal-body">
            <div className="row mb-3">
              <div className="col-md-6">
                <p className="mb-1">
                  <strong>{t('appointmentOf')}</strong>{' '}
                  {translateDynamic(`appointment.type.${specialty}`, specialty)}
                </p>
                <p className="mb-1">
                  <strong>{t('date')}</strong> {formatDate(appointment.date, language)} &bull;{' '}
                  <strong>{t('time')}</strong> {formatTime(appointment.time)}
                </p>
                <p className="mb-0">
                  <strong>{t('place')}</strong>{' '}
                  {translateDynamic(`appointment.place.${appointment.place}`, appointment.place)}
                </p>
              </div>
              <div className="col-md-6">
                <p className="mb-1">
                  <strong>{t('attendedBy')}</strong> {appointment.doctor.firstName}{' '}
                  {appointment.doctor.lastName}
                </p>
                {appointment.doctor.medicalLicenseNumber && (
                  <p className="mb-1">
                    <strong>{t('medicalLicenseNumber')}</strong>{' '}
                    {appointment.doctor.medicalLicenseNumber}
                  </p>
                )}
                {encounter?.finalizedAt && (
                  <span className="badge ms-pill-primary">{t('encounterSealedBadge')}</span>
                )}
              </div>
            </div>

            {encounter ? (
              <>
                <hr />
                {encounter.primaryDiagnosisCode && (
                  <div className="alert alert-light border">
                    <strong>{t('primaryDiagnosisIcd10')}:</strong>{' '}
                    <span className="badge ms-pill-neutral me-2">{encounter.primaryDiagnosisCode}</span>
                    {encounter.primaryDiagnosisName}
                    {encounter.secondaryDiagnoses && (
                      <div className="small text-muted mt-1">
                        <strong>{t('secondaryDiagnoses')}:</strong> {encounter.secondaryDiagnoses}
                      </div>
                    )}
                  </div>
                )}

                <h6 className="fw-bold mt-3">{t('vitalSigns')}</h6>
                <div className="row g-2 mb-3 small">
                  {encounter.systolicBp && encounter.diastolicBp && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>PA:</strong> {encounter.systolicBp}/{encounter.diastolicBp} mmHg
                      </div>
                    </div>
                  )}
                  {encounter.heartRate && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>FC:</strong> {encounter.heartRate} lpm
                      </div>
                    </div>
                  )}
                  {encounter.temperature && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>Temp:</strong> {encounter.temperature} °C
                      </div>
                    </div>
                  )}
                  {encounter.oxygenSaturation && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>SpO2:</strong> {encounter.oxygenSaturation}%
                      </div>
                    </div>
                  )}
                  {encounter.weightKg && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>{t('weightKg')}:</strong> {encounter.weightKg}
                      </div>
                    </div>
                  )}
                  {encounter.heightCm && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>{t('heightCm')}:</strong> {encounter.heightCm}
                      </div>
                    </div>
                  )}
                  {encounter.bmi && (
                    <div className="col-6 col-md-3">
                      <div className="p-2 border rounded bg-light">
                        <strong>{t('bmiLabel')}:</strong> {encounter.bmi}
                      </div>
                    </div>
                  )}
                </div>

                {encounter.chiefComplaint && (
                  <p>
                    <strong>{t('chiefComplaint')}:</strong> {encounter.chiefComplaint}
                  </p>
                )}
                {encounter.assessment && (
                  <p>
                    <strong>{t('assessmentLabel')}:</strong> {encounter.assessment}
                  </p>
                )}
                {encounter.treatmentPlan && (
                  <p>
                    <strong>{t('treatmentPlan')}:</strong> {encounter.treatmentPlan}
                  </p>
                )}
                {encounter.patientRecommendations && (
                  <div className="alert alert-success">
                    <strong>{t('patientRecommendations')}:</strong>
                    <p className="mb-0 mt-1">{encounter.patientRecommendations}</p>
                  </div>
                )}
                {encounter.addendumNotes && (
                  <div className="alert alert-secondary">
                    <strong>{t('addendumTitle')}:</strong>
                    <pre className="mb-0 mt-1" style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                      {encounter.addendumNotes}
                    </pre>
                  </div>
                )}
              </>
            ) : (
              <div className="alert alert-info">{t('noClinicalConsultations')}</div>
            )}

            {orders.length > 0 && (
              <>
                <hr />
                <h6 className="fw-bold">{t('ordersCreatedInVisit')}</h6>
                {orders.map((order) => (
                  <div key={order.id} className="border rounded p-2 mb-2 bg-light">
                    <div className="d-flex justify-content-between">
                      <strong>
                        {translateDynamic(`order.type.${order.orderType}`, order.orderType)}
                      </strong>
                      <span className="badge ms-pill-neutral">
                        {translateDynamic(`order.status.${order.status}`, order.status)}
                      </span>
                    </div>
                    <p className="mb-1 small">{order.description}</p>
                    {order.items && order.items.length > 0 && (
                      <ul className="mb-0 small">
                        {order.items.map((item) => (
                          <li key={item.id}>
                            <strong>{item.itemName}</strong>
                            {item.code ? ` (${item.code})` : ''}
                            {item.dosage ? ` — ${item.dosage}` : ''}
                            {item.frequency ? `, ${item.frequency}` : ''}
                            {item.duration ? `, ${item.duration}` : ''}
                            {item.quantity ? ` (${t('quantityLabel')}: ${item.quantity})` : ''}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </>
            )}

            {documents.length > 0 && (
              <>
                <hr />
                <h6 className="fw-bold">{t('results')}</h6>
                <div className="d-flex flex-wrap gap-2">
                  {documents.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      className="btn btn-outline-primary btn-sm"
                      onClick={() => void documentService.openDocumentInNewTab(doc.id)}
                    >
                      <i className="bi bi-file-earmark-pdf me-1" />
                      {doc.name} ({formatDateTime(doc.uploadDate, language)})
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="modal-footer flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => void pdfService.downloadAppointmentSummaryPdf(appointment.id)}
            >
              <i className="bi bi-file-earmark-pdf me-1" />
              {t('downloadSummaryPdf')}
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => void pdfService.downloadAttendanceCertificatePdf(appointment.id)}
            >
              <i className="bi bi-award me-1" />
              {t('downloadCertificatePdf')}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void fhirService.downloadAppointmentBundle(appointment.id)}
            >
              <i className="bi bi-braces me-1" />
              {t('exportFhirJson')}
            </button>
            <button type="button" className="btn btn-primary" onClick={() => window.print()}>
              <i className="bi bi-printer me-1" />
              {t('printSummary')}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
