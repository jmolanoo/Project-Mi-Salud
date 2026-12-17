import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusAlert } from '../../components/common/StatusAlert';
import { UsersTable } from '../../components/common/UsersTable';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { supportStaffService } from '../../services/supportStaffService';
import type { UserSummary } from '../../types/user';

export function SupportPatientsPage() {
  const { t, translateDynamic } = useLanguage();
  const navigate = useNavigate();

  const [patients, setPatients] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Register patient modal state
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [documentType, setDocumentType] = useState('cc');
  const [documentNumber, setDocumentNumber] = useState('');
  const [gender, setGender] = useState('Male');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadPatients = useCallback(
    async (docNum?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await supportStaffService.getPatients(docNum);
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

  const handleRegisterPatient = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await supportStaffService.registerPatient({
        firstName,
        lastName,
        documentType,
        documentNumber,
        gender,
        phoneNumber,
        email,
        address,
        department,
        city,
        ...(password.trim() ? { password } : {}),
      });
      setShowRegisterModal(false);
      setFirstName('');
      setLastName('');
      setDocumentNumber('');
      setPhoneNumber('');
      setEmail('');
      setAddress('');
      setDepartment('');
      setCity('');
      setPassword('');
      setSuccess(t('patientRegisteredSuccess'));
      await loadPatients();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mt-5 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <h1 className="mb-0">{t('allPatientsTitle')}</h1>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowRegisterModal(true)}
        >
          {t('registerNewPatient')}
        </button>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />
      <SearchBar onSearch={(q) => void loadPatients(q)} />
      <hr />
      {loading ? (
        <LoadingSpinner />
      ) : (
        <UsersTable
          users={patients}
          onActionClick={(patient) => navigate(`/support-staff/patients/${patient.id}`)}
        />
      )}

      {showRegisterModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => !submitting && setShowRegisterModal(false)}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('registerNewPatient')}</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowRegisterModal(false)}
                />
              </div>
              <form onSubmit={handleRegisterPatient}>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">{t('names')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('lastNames')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('documentType')}</label>
                      <select
                        className="form-select"
                        value={documentType}
                        onChange={(e) => setDocumentType(e.target.value)}
                      >
                        <option value="cc">{t('cc')}</option>
                        <option value="ti">{t('ti')}</option>
                        <option value="ce">{t('ce')}</option>
                        <option value="passport">{t('passport')}</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('documentNumber')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('gender')}</label>
                      <select
                        className="form-select"
                        value={gender}
                        onChange={(e) => setGender(e.target.value)}
                      >
                        <option value="Male">{t('user.gender.Male')}</option>
                        <option value="Female">{t('user.gender.Female')}</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('phone')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('email')}</label>
                      <input
                        type="email"
                        className="form-control"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('address')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('department')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">{t('city')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label">{t('optionalPasswordHint')}</label>
                      <input
                        type="password"
                        className="form-control"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowRegisterModal(false)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {t('registerButton')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
