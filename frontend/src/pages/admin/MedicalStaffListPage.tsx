import { useCallback, useEffect, useState } from 'react';
import { AdminEditStaffModal } from '../../components/common/AdminEditStaffModal';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusAlert } from '../../components/common/StatusAlert';
import { UsersTable } from '../../components/common/UsersTable';
import { useLanguage } from '../../context/LanguageContext';
import { adminService } from '../../services/adminService';
import { extractErrorCode } from '../../services/apiClient';
import type { AdminUpdateUserPayload, UserSummary } from '../../types/user';

export function MedicalStaffListPage() {
  const { t, translateDynamic } = useLanguage();
  const [staff, setStaff] = useState<UserSummary[]>([]);
  const [selected, setSelected] = useState<UserSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadStaff = useCallback(
    async (query?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await adminService.getStaffByRole('ROLE_MEDICAL_STAFF', query);
        setStaff(res);
      } catch (err) {
        setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
      } finally {
        setLoading(false);
      }
    },
    [t, translateDynamic]
  );

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleSave = async (userId: number, payload: AdminUpdateUserPayload) => {
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await adminService.updateUser(userId, payload);
      setSelected(updated);
      setSuccess(t('staffUpdatedSuccess'));
      await loadStaff();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (userId: number, nextActive: boolean) => {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await adminService.setUserActive(userId, nextActive);
      setSelected(updated);
      await loadStaff();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <h1>{t('medicalStaffListTitle')}</h1>
      <hr />
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />
      <SearchBar
        placeholder={t('searchByNameOrDocPlaceholder')}
        onSearch={(q) => void loadStaff(q)}
      />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <UsersTable
          users={staff}
          showSpecialty
          showHorary
          showStatus
          onActionClick={(user) => setSelected(user)}
        />
      )}

      <AdminEditStaffModal
        user={selected}
        isMedical
        submitting={submitting}
        onClose={() => setSelected(null)}
        onSave={handleSave}
        onToggleActive={handleToggleActive}
      />
    </div>
  );
}
