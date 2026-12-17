import { type FormEvent, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { UpdateClinicalProfilePayload, UserProfile } from '../../types/user';

interface ClinicalProfileModalProps {
  show: boolean;
  patient: UserProfile;
  onClose: () => void;
  onSave: (payload: UpdateClinicalProfilePayload) => Promise<void>;
}

const BLOOD_TYPES = ['', 'O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

export function ClinicalProfileModal({
  show,
  patient,
  onClose,
  onSave,
}: ClinicalProfileModalProps) {
  const { t } = useLanguage();
  const [birthDate, setBirthDate] = useState(patient.birthDate ?? '');
  const [bloodType, setBloodType] = useState(patient.bloodType ?? '');
  const [allergies, setAllergies] = useState(patient.allergies ?? '');
  const [chronicConditions, setChronicConditions] = useState(patient.chronicConditions ?? '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    patient.emergencyContactName ?? ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    patient.emergencyContactPhone ?? ''
  );
  const [insuranceRegime, setInsuranceRegime] = useState(patient.insuranceRegime ?? '');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!show) return;
    setBirthDate(patient.birthDate ?? '');
    setBloodType(patient.bloodType ?? '');
    setAllergies(patient.allergies ?? '');
    setChronicConditions(patient.chronicConditions ?? '');
    setEmergencyContactName(patient.emergencyContactName ?? '');
    setEmergencyContactPhone(patient.emergencyContactPhone ?? '');
    setInsuranceRegime(patient.insuranceRegime ?? '');
  }, [show, patient]);

  if (!show) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSave({
        birthDate: birthDate || null,
        bloodType,
        allergies,
        chronicConditions,
        emergencyContactName,
        emergencyContactPhone,
        insuranceRegime,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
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
      <div className="modal-dialog modal-lg modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">{t('editClinicalData')}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
          </div>
          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label">{t('birthDate')}</label>
                  <input
                    type="date"
                    className="form-control"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">{t('bloodType')}</label>
                  <select
                    className="form-select"
                    value={bloodType}
                    onChange={(e) => setBloodType(e.target.value)}
                  >
                    {BLOOD_TYPES.map((bt) => (
                      <option key={bt} value={bt}>
                        {bt || '-'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-md-4">
                  <label className="form-label">{t('insuranceRegime')}</label>
                  <input
                    type="text"
                    className="form-control"
                    value={insuranceRegime}
                    onChange={(e) => setInsuranceRegime(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">{t('allergies')}</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">{t('chronicConditions')}</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={chronicConditions}
                    onChange={(e) => setChronicConditions(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">{t('emergencyContactName')}</label>
                  <input
                    type="text"
                    className="form-control"
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">{t('emergencyContactPhone')}</label>
                  <input
                    type="text"
                    className="form-control"
                    value={emergencyContactPhone}
                    onChange={(e) => setEmergencyContactPhone(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                {t('cancel')}
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {t('saveChanges')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
