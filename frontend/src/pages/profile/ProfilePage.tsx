import { type ChangeEvent, type FormEvent, useRef, useState } from 'react';
import { FamilyProxySection } from '../../components/common/FamilyProxySection';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { profileService } from '../../services/profileService';
import { formatDate } from '../../utils/formatters';

export function ProfilePage() {
  const { user, role, setUser } = useAuth();
  const { t, translateDynamic } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit contact state
  const [editingContact, setEditingContact] = useState(false);
  const [email, setEmail] = useState(user?.email ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [address, setAddress] = useState(user?.address ?? '');
  const [department, setDepartment] = useState(user?.department ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const [savingContact, setSavingContact] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) {
    return null;
  }

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccess(null);
    setUploading(true);
    try {
      const updated = await profileService.updateProfilePicture(file);
      setUser(updated);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleStartEditContact = () => {
    setEmail(user.email);
    setPhoneNumber(user.phoneNumber);
    setAddress(user.address);
    setDepartment(user.department);
    setCity(user.city);
    setEditingContact(true);
  };

  const handleSaveContact = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSavingContact(true);
    try {
      const updated = await profileService.updateProfile({
        email,
        phoneNumber,
        address,
        department,
        city,
      });
      setUser(updated);
      setEditingContact(false);
      setSuccess(t('profileUpdatedSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSavingContact(false);
    }
  };

  const handleChangePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setError(t('auth.passwordsDoNotMatch'));
      return;
    }
    setError(null);
    setSuccess(null);
    setSavingPassword(true);
    try {
      await profileService.changePassword({ currentPassword, newPassword, confirmPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess(t('passwordChangedSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="container my-5">
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <div className="row">
        <div className="col-md-5">
          <div className="card mb-3">
            <div className="card-body text-center">
              <h1>
                {user.firstName} {user.lastName}
              </h1>
              <img
                src={user.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
                alt="profile"
                className="img-fluid rounded-circle profile-avatar-xl my-3"
              />
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => void handleFileChange(e)}
                />
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {t('changeProfilePicture')}
                </button>
              </div>
            </div>
          </div>

          <div className="card mb-3">
            <div className="card-body">
              <h3 className="mb-3">{t('changePasswordTitle')}</h3>
              <form onSubmit={handleChangePassword}>
                <div className="mb-2">
                  <label htmlFor="currentPassword" className="form-label">
                    {t('currentPassword')}
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    className="form-control"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-2">
                  <label htmlFor="newPassword" className="form-label">
                    {t('newPassword')}
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    className="form-control"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={4}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="confirmPassword" className="form-label">
                    {t('confirmPassword')}
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    className="form-control"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={4}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                  {t('saveChanges')}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-md-7">
          <div className="card">
            <div className="card-body">
              <h2>{t('personalInformation')}</h2>
              <p>
                <strong>{t('user')}</strong>{' '}
                {translateDynamic(`user.rol.${user.role}`, user.role)}
              </p>
              <p>
                <strong>{t('names')}</strong> {user.firstName}
              </p>
              <p>
                <strong>{t('lastNames')}</strong> {user.lastName}
              </p>
              <p>
                <strong>{t('documentType')}</strong>{' '}
                {translateDynamic(
                  `user.documentType.${user.documentType.toLowerCase()}`,
                  user.documentType
                )}
              </p>
              <p>
                <strong>{t('documentNumber')}</strong> {user.documentNumber}
              </p>
              <hr />
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h2 className="mb-0">{t('contactInformation')}</h2>
                {!editingContact && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleStartEditContact}
                  >
                    {t('editContactInfo')}
                  </button>
                )}
              </div>

              {editingContact ? (
                <form onSubmit={handleSaveContact}>
                  <div className="mb-2">
                    <label className="form-label">{t('phone')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('email')}</label>
                    <input
                      type="email"
                      className="form-control"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('address')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                    />
                  </div>
                  <div className="row mb-3">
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
                  </div>
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setEditingContact(false)}
                    >
                      {t('cancel')}
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={savingContact}>
                      {t('saveChanges')}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <p>
                    <strong>{t('phone')}</strong> {user.phoneNumber}
                  </p>
                  <p>
                    <strong>{t('email')}</strong> {user.email}
                  </p>
                  <p>
                    <strong>{t('address')}</strong> {user.address}
                  </p>
                  <p>
                    <strong>{t('department')}</strong> {user.department}
                  </p>
                  <p>
                    <strong>{t('city')}</strong> {user.city}
                  </p>
                </>
              )}
              <hr />
              <h2 className="mb-3">{t('clinicalData')}</h2>
              <p>
                <strong>{t('birthDate')}</strong>{' '}
                {user.birthDate ? formatDate(user.birthDate) : '—'}
                {user.age != null ? ` (${user.age} ${t('yearsOld')})` : ''}
              </p>
              <p>
                <strong>{t('bloodType')}</strong> {user.bloodType || '—'}
              </p>
              <p>
                <strong>{t('allergies')}:</strong>{' '}
                <span className={user.allergies ? 'text-danger fw-semibold' : ''}>
                  {user.allergies || t('noKnownAllergies')}
                </span>
              </p>
              <p>
                <strong>{t('chronicConditions')}:</strong>{' '}
                {user.chronicConditions || '—'}
              </p>
              <p>
                <strong>{t('insuranceRegime')}:</strong> {user.insuranceRegime || '—'}
              </p>
              <p>
                <strong>{t('emergencyContactName')}:</strong>{' '}
                {user.emergencyContactName
                  ? `${user.emergencyContactName}${user.emergencyContactPhone ? ` (${user.emergencyContactPhone})` : ''}`
                  : '—'}
              </p>
              {user.medicalLicenseNumber && (
                <p>
                  <strong>{t('medicalLicenseNumber')}</strong> {user.medicalLicenseNumber}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {role === 'ROLE_PATIENT' && <FamilyProxySection />}
    </div>
  );
}
