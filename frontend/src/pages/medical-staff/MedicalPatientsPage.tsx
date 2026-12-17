import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusAlert } from '../../components/common/StatusAlert';
import { UsersTable } from '../../components/common/UsersTable';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { medicalStaffService } from '../../services/medicalStaffService';
import type { UserSummary } from '../../types/user';

export function MedicalPatientsPage() {
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [patients, setPatients] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPatients = useCallback(
    async (documentNumber?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await medicalStaffService.getPatients(documentNumber);
        setPatients(res);
      } catch (err) {
        setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
      } finally {
        setLoading(false);
      }
    },
    [t, translateDynamic]
  );

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  return (
    <div className="container mt-5 mb-5">
      <h1 className="mb-4">{t('yourPatients')}</h1>
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <SearchBar onSearch={(q) => void loadPatients(q)} />
      <hr />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <UsersTable
          users={patients}
          onActionClick={(patient) => navigate(`/medical-staff/patients/${patient.id}`)}
        />
      )}
    </div>
  );
}
