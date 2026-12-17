import { type FormEvent, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { MedicalSpecialty } from '../../types/common';
import type { AdminUpdateUserPayload, UserSummary } from '../../types/user';

interface AdminEditStaffModalProps {
  user: UserSummary | null;
  isMedical: boolean;
  submitting: boolean;
  onClose: () => void;
  onSave: (userId: number, payload: AdminUpdateUserPayload) => Promise<void>;
  onToggleActive: (userId: number, nextActive: boolean) => Promise<void>;
}

export function AdminEditStaffModal({
  user,
  isMedical,
  submitting,
  onClose,
  onSave,
  onToggleActive,
}: AdminEditStaffModalProps) {
  const { t, translateDynamic } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [email, setEmail] = useState('');
  const [medicalSpecialty, setMedicalSpecialty] = useState<MedicalSpecialty>('GENERAL');
  const [horaryStart, setHoraryStart] = useState('06:00');
  const [horaryEnd, setHoraryEnd] = useState('18:00');
  const [medicalLicenseNumber, setMedicalLicenseNumber] = useState('');

  useEffect(() => {
    if (!user) return;
    setEditing(false);
    setFirstName(user.firstName);
    setLastName(user.lastName);
    setPhoneNumber(user.phoneNumber);
    setEmail(user.email);
    setMedicalSpecialty(user.medicalSpecialty ?? 'GENERAL');
    setHoraryStart(user.horaryStart ? user.horaryStart.slice(0, 5) : '06:00');
    setHoraryEnd(user.horaryEnd ? user.horaryEnd.slice(0, 5) : '18:00');
    setMedicalLicenseNumber(user.medicalLicenseNumber ?? '');
  }, [user]);

  if (!user) return null;

  const isActive = user.userActive !== false;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSave(user.id, {
      firstName,
      lastName,
      phoneNumber,
      email,
      ...(isMedical
        ? {
            medicalSpecialty,
            horaryStart,
            horaryEnd,
            medicalLicenseNumber,
          }
        : {}),
    });
  };

  return (
    <div
      className="modal fade show d-block"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
      onClick={() => !submitting && onClose()}
    >
      <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">
              {editing ? t('editStaffTitle') : t('personalInformation')}
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          {!editing ? (
            <>
              <div className="modal-body">
                <p>
                  <strong>{t('names')}</strong> {user.firstName} {user.lastName}{' '}
                  <span className={`badge ms-1 ${isActive ? 'text-bg-success' : 'text-bg-danger'}`}>
                    {isActive ? t('activeBadge') : t('inactiveBadge')}
                  </span>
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
                {isMedical && (
                  <>
                    <p>
                      <strong>{t('specialty')}:</strong>{' '}
                      {user.medicalSpecialty
                        ? translateDynamic(
                            `appointment.type.${user.medicalSpecialty}`,
                            user.medicalSpecialty
                          )
                        : '-'}
                    </p>
                    <p>
                      <strong>{t('medicalLicenseNumber')}</strong>{' '}
                      {user.medicalLicenseNumber || '-'}
                    </p>
                  </>
                )}
                <p>
                  <strong>{t('phone')}</strong> {user.phoneNumber}
                </p>
                <p className="mb-0">
                  <strong>{t('email')}</strong> {user.email}
                </p>
              </div>
              <div className="modal-footer justify-content-between">
                <button
                  type="button"
                  className={`btn btn-sm ${isActive ? 'btn-outline-danger' : 'btn-outline-success'}`}
                  disabled={submitting}
                  onClick={() => void onToggleActive(user.id, !isActive)}
                >
                  {isActive ? t('deactivateButton') : t('activateButton')}
                </button>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setEditing(true)}
                  >
                    {t('edit')}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={onClose}>
                    {t('close')}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="row g-2 mb-2">
                  <div className="col-6">
                    <label className="form-label">{t('firstName')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="col-6">
                    <label className="form-label">{t('lastName')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>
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
                {isMedical && (
                  <>
                    <div className="row g-2 mb-2">
                      <div className="col-6">
                        <label className="form-label">{t('specialty')}</label>
                        <select
                          className="form-select"
                          value={medicalSpecialty}
                          onChange={(e) => setMedicalSpecialty(e.target.value as MedicalSpecialty)}
                        >
                          <option value="GENERAL">{t('appointment.type.GENERAL')}</option>
                          <option value="DENTISTRY">{t('appointment.type.DENTISTRY')}</option>
                          <option value="LABORATORY">{t('appointment.type.LABORATORY')}</option>
                          <option value="SPECIALIST">{t('appointment.type.SPECIALIST')}</option>
                        </select>
                      </div>
                      <div className="col-6">
                        <label className="form-label">{t('medicalLicenseNumber')}</label>
                        <input
                          type="text"
                          className="form-control"
                          value={medicalLicenseNumber}
                          onChange={(e) => setMedicalLicenseNumber(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="row g-2">
                      <div className="col-6">
                        <label className="form-label">{t('horaryStart')}</label>
                        <input
                          type="time"
                          className="form-control"
                          value={horaryStart}
                          onChange={(e) => setHoraryStart(e.target.value)}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">{t('horaryEnd')}</label>
                        <input
                          type="time"
                          className="form-control"
                          value={horaryEnd}
                          onChange={(e) => setHoraryEnd(e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => setEditing(false)}
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? t('loading') : t('saveChanges')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
