import { type FormEvent, useState } from 'react';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { adminService } from '../../services/adminService';
import { extractErrorCode } from '../../services/apiClient';
import type { MedicalSpecialty, RoleName } from '../../types/common';
import type { UserSummary } from '../../types/user';

export function RegisterStaffPage() {
  const { t, translateDynamic } = useLanguage();

  // Register form state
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
  const [role, setRole] = useState<RoleName>('ROLE_SUPPORT_STAFF');
  const [medicalSpecialty, setMedicalSpecialty] = useState<MedicalSpecialty>('GENERAL');
  const [horaryStart, setHoraryStart] = useState('06:00');
  const [horaryEnd, setHoraryEnd] = useState('18:00');

  // Assign role state
  const [searchDoc, setSearchDoc] = useState('');
  const [foundUser, setFoundUser] = useState<UserSummary | null>(null);
  const [newRole, setNewRole] = useState<RoleName>('ROLE_SUPPORT_STAFF');
  const [assignSpecialty, setAssignSpecialty] = useState<MedicalSpecialty>('GENERAL');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegisterSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await adminService.registerStaff({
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
        password,
        role,
        ...(role === 'ROLE_MEDICAL_STAFF'
          ? { medicalSpecialty, horaryStart, horaryEnd }
          : {}),
      });
      setFirstName('');
      setLastName('');
      setDocumentNumber('');
      setPhoneNumber('');
      setEmail('');
      setAddress('');
      setDepartment('');
      setCity('');
      setPassword('');
      setSuccess(t('staffRegisteredSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchUser = async (event: FormEvent) => {
    event.preventDefault();
    if (!searchDoc.trim()) return;
    setError(null);
    setSuccess(null);
    try {
      const user = await adminService.searchUserByDocument(searchDoc.trim());
      setFoundUser(user);
    } catch (err) {
      setFoundUser(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  const handleAssignRole = async (event: FormEvent) => {
    event.preventDefault();
    if (!foundUser) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      const updated = await adminService.assignRole(foundUser.id, {
        newRole,
        ...(newRole === 'ROLE_MEDICAL_STAFF' ? { medicalSpecialty: assignSpecialty } : {}),
      });
      setFoundUser(updated);
      setSuccess(t('roleAssignedSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container my-5">
      <h1>{t('registerNewStaffTitle')}</h1>
      <hr />
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <div className="row">
        <div className="col-md-8 mb-4">
          <h3>{t('registerNewStaffSubtitle')}</h3>
          <form onSubmit={handleRegisterSubmit}>
            <div className="row">
              <div className="col-md-6">
                <div className="mb-3">
                  <label htmlFor="firstName" className="form-label">
                    {t('names')}
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    className="form-control"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="lastName" className="form-label">
                    {t('lastNames')}
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    className="form-control"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="documentType" className="form-label">
                    {t('documentType')}
                  </label>
                  <select
                    id="documentType"
                    className="form-select"
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value)}
                    required
                  >
                    <option value="cc">{t('cc')}</option>
                    <option value="ti">{t('ti')}</option>
                    <option value="ce">{t('ce')}</option>
                    <option value="passport">{t('passport')}</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="documentNumber" className="form-label">
                    {t('documentNumber')}
                  </label>
                  <input
                    id="documentNumber"
                    type="text"
                    className="form-control"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="gender" className="form-label">
                    {t('gender')}
                  </label>
                  <select
                    id="gender"
                    className="form-select"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    required
                  >
                    <option value="Male">{t('user.gender.Male')}</option>
                    <option value="Female">{t('user.gender.Female')}</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="phoneNumber" className="form-label">
                    {t('phone')}
                  </label>
                  <input
                    id="phoneNumber"
                    type="text"
                    className="form-control"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="col-md-6">
                <div className="mb-3">
                  <label htmlFor="email" className="form-label">
                    {t('email')}
                  </label>
                  <input
                    id="email"
                    type="email"
                    className="form-control"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="address" className="form-label">
                    {t('address')}
                  </label>
                  <input
                    id="address"
                    type="text"
                    className="form-control"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="department" className="form-label">
                    {t('department')}
                  </label>
                  <input
                    id="department"
                    type="text"
                    className="form-control"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="city" className="form-label">
                    {t('city')}
                  </label>
                  <input
                    id="city"
                    type="text"
                    className="form-control"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="password" className="form-label">
                    {t('password')}
                  </label>
                  <input
                    id="password"
                    type="password"
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label htmlFor="role" className="form-label">
                    {t('newRole')}
                  </label>
                  <select
                    id="role"
                    className="form-select"
                    value={role}
                    onChange={(e) => setRole(e.target.value as RoleName)}
                    required
                  >
                    <option value="ROLE_SUPPORT_STAFF">{t('supportStaff')}</option>
                    <option value="ROLE_MEDICAL_STAFF">{t('medicalStaff')}</option>
                  </select>
                </div>

                {role === 'ROLE_MEDICAL_STAFF' && (
                  <>
                    <div className="mb-3">
                      <label htmlFor="medicalSpecialty" className="form-label">
                        {t('medicalSpecialty')}
                      </label>
                      <select
                        id="medicalSpecialty"
                        className="form-select"
                        value={medicalSpecialty}
                        onChange={(e) => setMedicalSpecialty(e.target.value as MedicalSpecialty)}
                      >
                        <option value="GENERAL">{t('generalMedicine')}</option>
                        <option value="DENTISTRY">{t('dentist')}</option>
                        <option value="LABORATORY">{t('lab')}</option>
                        <option value="SPECIALIST">{t('specialist')}</option>
                      </select>
                    </div>
                    <div className="mb-3">
                      <label htmlFor="horaryStart" className="form-label">
                        {t('horaryStart')}
                      </label>
                      <input
                        id="horaryStart"
                        type="time"
                        className="form-control"
                        value={horaryStart}
                        onChange={(e) => setHoraryStart(e.target.value)}
                      />
                      <label htmlFor="horaryEnd" className="form-label mt-2">
                        {t('horaryEnd')}
                      </label>
                      <input
                        id="horaryEnd"
                        type="time"
                        className="form-control"
                        value={horaryEnd}
                        onChange={(e) => setHoraryEnd(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {t('registerButton')}
            </button>
          </form>
        </div>

        <div className="col-md-4">
          <div className="card mt-1">
            <div className="card-body">
              <h3>{t('assignRoleTitle')}</h3>
              <form onSubmit={handleSearchUser} className="mb-3">
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder={t('searchHolder')}
                    value={searchDoc}
                    onChange={(e) => setSearchDoc(e.target.value)}
                  />
                  <button className="btn btn-outline-secondary" type="submit">
                    {t('search')}
                  </button>
                </div>
              </form>

              {foundUser && (
                <form onSubmit={handleAssignRole}>
                  <div className="mb-3">
                    <label className="form-label">{t('selectUser')}</label>
                    <input
                      type="text"
                      className="form-control"
                      readOnly
                      value={`${foundUser.firstName} ${foundUser.lastName} - ${foundUser.documentNumber}`}
                    />
                  </div>
                  <div className="mb-3">
                    <label htmlFor="newRole" className="form-label">
                      {t('newRole')}
                    </label>
                    <select
                      id="newRole"
                      className="form-select"
                      value={newRole}
                      onChange={(e) => setNewRole(e.target.value as RoleName)}
                      required
                    >
                      <option value="ROLE_SUPPORT_STAFF">{t('supportStaff')}</option>
                      <option value="ROLE_MEDICAL_STAFF">{t('medicalStaff')}</option>
                    </select>
                  </div>
                  {newRole === 'ROLE_MEDICAL_STAFF' && (
                    <div className="mb-3">
                      <label htmlFor="assignSpecialty" className="form-label">
                        {t('medicalSpecialty')}
                      </label>
                      <select
                        id="assignSpecialty"
                        className="form-select"
                        value={assignSpecialty}
                        onChange={(e) => setAssignSpecialty(e.target.value as MedicalSpecialty)}
                      >
                        <option value="GENERAL">{t('generalMedicine')}</option>
                        <option value="DENTISTRY">{t('dentist')}</option>
                        <option value="LABORATORY">{t('lab')}</option>
                        <option value="SPECIALIST">{t('specialist')}</option>
                      </select>
                    </div>
                  )}
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {t('assignRoleButton')}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
