import { useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { AppointmentDto } from '../../types/appointment';
import type { DocumentDto } from '../../types/document';
import type { AppointmentSummaryDto, ClinicalEncounterDto } from '../../types/encounter';
import type { OrderDto } from '../../types/order';
import { formatDate, formatTime } from '../../utils/formatters';
import { AfterVisitSummaryModal } from './AfterVisitSummaryModal';
import { AppointmentCard } from './AppointmentCard';
import { AppointmentDetailModal } from './AppointmentDetailModal';
import { DocumentCard } from './DocumentCard';
import { EmptyState } from './EmptyState';
import { OrderCard } from './OrderCard';

interface PatientHistorySectionProps {
  finishedAppointments: AppointmentDto[];
  completedOrders: OrderDto[];
  documents: DocumentDto[];
  encounters?: ClinicalEncounterDto[];
  onLoadSummary?: (appointmentId: number) => Promise<AppointmentSummaryDto>;
  appointmentsHeading?: string;
  ordersHeading?: string;
  resultsHeading?: string;
}

export function PatientHistorySection({
  finishedAppointments,
  completedOrders,
  documents,
  encounters = [],
  onLoadSummary,
  appointmentsHeading,
  ordersHeading,
  resultsHeading,
}: PatientHistorySectionProps) {
  const { language, t } = useLanguage();
  const [selectedAppointment, setSelectedAppointment] = useState<AppointmentDto | null>(null);
  const [avsSummary, setAvsSummary] = useState<AppointmentSummaryDto | null>(null);

  const handleOpenDetails = async (appointment: AppointmentDto) => {
    if (onLoadSummary) {
      try {
        const res = await onLoadSummary(appointment.id);
        setAvsSummary(res);
        return;
      } catch {
        // Fallback to simple appointment modal
      }
    }
    const matchingEncounter = encounters.find((e) => e.appointmentId === appointment.id) ?? null;
    if (matchingEncounter) {
      setAvsSummary({
        appointment,
        encounter: matchingEncounter,
        orders: completedOrders.filter((o) => o.sourceAppointmentId === appointment.id),
        documents: documents.filter((d) => d.appointmentId === appointment.id),
      });
      return;
    }
    setSelectedAppointment(appointment);
  };

  return (
    <>
      {encounters.length > 0 && (
        <div className="row mb-4">
          <div className="col-md-12">
            <h2 className="mb-3">{t('clinicalConsultations')}</h2>
            {encounters.map((enc) => (
              <div className="card mb-3" key={enc.id}>
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-center mb-2">
                    <h5 className="card-title mb-0">
                      {enc.primaryDiagnosisCode ? (
                        <>
                          <span className="badge ms-pill-neutral me-2">{enc.primaryDiagnosisCode}</span>
                          {enc.primaryDiagnosisName}
                        </>
                      ) : (
                        t('soapSection')
                      )}
                    </h5>
                    <span className="small text-muted">
                      {formatDate(enc.appointmentDate, language)} {formatTime(enc.appointmentTime)} &bull; Dr.{' '}
                      {enc.doctor.firstName} {enc.doctor.lastName}
                    </span>
                  </div>
                  {enc.chiefComplaint && (
                    <p className="mb-1">
                      <strong>{t('chiefComplaint')}:</strong> {enc.chiefComplaint}
                    </p>
                  )}
                  {enc.patientRecommendations && (
                    <p className="mb-0">
                      <strong>{t('patientRecommendations')}:</strong> {enc.patientRecommendations}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="row mb-3">
        <div className="col-md-12">
          <h2 className="mb-4">{appointmentsHeading ?? t('yourLastAppointments')}</h2>
          {finishedAppointments.length === 0 ? (
            <EmptyState message={t('noAppointmentsHistory')} imageWidth={200} />
          ) : (
            <div className="row">
              {finishedAppointments.map((appointment) => (
                <div className="col-md-6 mb-3" key={appointment.id}>
                  <AppointmentCard
                    appointment={appointment}
                    titlePrefix={t('appointmentOf')}
                    actions={
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void handleOpenDetails(appointment)}
                      >
                        {t('moreDetails')}
                      </button>
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="row mb-3">
        <div className="col-md-12">
          <h2 className="mb-4">{ordersHeading ?? t('yourLastOrders')}</h2>
          {completedOrders.length === 0 ? (
            <EmptyState message={t('noOrdersCompleted')} />
          ) : (
            completedOrders.map((order) => (
              <OrderCard key={order.id} order={order} showAuthorizedBy />
            ))
          )}
        </div>
      </div>

      <div className="row mb-5">
        <h2 className="mb-4">{resultsHeading ?? t('yourLastResults')}</h2>
        {documents.length === 0 ? (
          <EmptyState message={t('noDocuments')} imageWidth={200} />
        ) : (
          documents.map((doc) => (
            <div className="col-md-4 mb-4" key={doc.id}>
              <DocumentCard document={doc} />
            </div>
          ))
        )}
      </div>

      <AppointmentDetailModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
      />

      <AfterVisitSummaryModal summary={avsSummary} onClose={() => setAvsSummary(null)} />
    </>
  );
}
