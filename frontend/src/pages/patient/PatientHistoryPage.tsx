import { useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { PatientHistorySection } from '../../components/common/PatientHistorySection';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import type { PatientClinicalSummaryDto } from '../../types/document';

export function PatientHistoryPage() {
  const { t, translateDynamic } = useLanguage();
  const [summary, setSummary] = useState<PatientClinicalSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await patientService.getHistory(0, 3);
        if (active) setSummary(data);
      } catch (err) {
        if (active) setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [t, translateDynamic]);

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-4">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <div className="row mb-3">
        <h2 className="text mt-3">{t('medicalHistory')}</h2>
        <h6>{t('medicalHistoryDescription')}</h6>
        <hr />
      </div>
      {summary && (
        <PatientHistorySection
          finishedAppointments={summary.finishedAppointments}
          completedOrders={summary.completedOrders}
          documents={summary.documents.content}
          encounters={summary.encounters}
          onLoadSummary={patientService.getAppointmentSummary}
        />
      )}
    </div>
  );
}
