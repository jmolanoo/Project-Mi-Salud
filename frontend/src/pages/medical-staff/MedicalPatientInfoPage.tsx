import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ClinicalAlertBanner } from '../../components/common/ClinicalAlertBanner';
import { ClinicalProfileModal } from '../../components/common/ClinicalProfileModal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { PatientHistorySection } from '../../components/common/PatientHistorySection';
import { StatusAlert } from '../../components/common/StatusAlert';
import { UploadDocumentCard } from '../../components/common/UploadDocumentCard';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { medicalStaffService } from '../../services/medicalStaffService';
import type { DocumentType } from '../../types/common';
import type { PatientClinicalSummaryDto } from '../../types/document';
import type { UpdateClinicalProfilePayload } from '../../types/user';

export function MedicalPatientInfoPage() {
  const { id } = useParams();
  const patientId = Number(id);
  const { t, translateDynamic } = useLanguage();

  const [summary, setSummary] = useState<PatientClinicalSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showClinicalModal, setShowClinicalModal] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await medicalStaffService.getPatientInformation(patientId, 0, 3);
      setSummary(res);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [patientId, t, translateDynamic]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleUpload = async (documentType: DocumentType, file: File) => {
    await medicalStaffService.uploadPatientDocument(patientId, documentType, file);
    setSuccess(t('documentUploadedSuccess'));
    await loadSummary();
  };

  const handleSaveClinicalProfile = async (payload: UpdateClinicalProfilePayload) => {
    await medicalStaffService.updateClinicalProfile(Number(patientId), payload);
    setSuccess(t('clinicalProfileUpdated'));
    await loadSummary();
  };

  if (loading || !summary) {
    return <LoadingSpinner />;
  }

  const { patient } = summary;

  return (
    <div className="container mt-5">
      <h2>{t('patientInformation')}</h2>
      <hr />
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ClinicalAlertBanner
        patient={patient}
        actions={
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={() => setShowClinicalModal(true)}
          >
            {t('editClinicalData')}
          </button>
        }
      />

      <div className="row mb-3 align-items-center">
        <div className="col-md-3 text-center">
          <img
            src={patient.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
            alt={patient.firstName}
            className="img-fluid rounded-circle profile-avatar-lg"
          />
        </div>
        <div className="col-md-3">
          <p className="card-text mb-3">
            <strong>{t('patientName')}</strong> {patient.firstName} {patient.lastName}
            <br />
            <strong>{t('documentType')}</strong>{' '}
            {translateDynamic(
              `user.documentType.${patient.documentType.toLowerCase()}`,
              patient.documentType
            )}
            <br />
            <strong>{t('documentNumber')}</strong> {patient.documentNumber}
            <br />
            <strong>{t('gender')}</strong>{' '}
            {translateDynamic(`user.gender.${patient.gender}`, patient.gender)}
            <br />
            <strong>{t('phone')}</strong> {patient.phoneNumber}
            <br />
            <strong>{t('email')}</strong> {patient.email}
          </p>
        </div>
        <div className="col-md-6">
          <UploadDocumentCard onUpload={handleUpload} />
        </div>
      </div>

      <div className="row mb-3">
        <hr />
        <h2>{t('patientHistory')}</h2>
      </div>

      <PatientHistorySection
        finishedAppointments={summary.finishedAppointments}
        completedOrders={summary.completedOrders}
        documents={summary.documents.content}
        encounters={summary.encounters}
        appointmentsHeading={t('lastAppointments')}
        ordersHeading={t('lastOrders')}
        resultsHeading={t('lastResults')}
      />

      <ClinicalProfileModal
        show={showClinicalModal}
        patient={patient}
        onClose={() => setShowClinicalModal(false)}
        onSave={handleSaveClinicalProfile}
      />
    </div>
  );
}
