import type { ReactNode } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { UserSummary } from '../../types/user';

interface ClinicalAlertBannerProps {
  patient: UserSummary;
  actions?: ReactNode;
}

export function ClinicalAlertBanner({ patient, actions }: ClinicalAlertBannerProps) {
  const { t, translateDynamic } = useLanguage();

  return (
    <div className="card mb-4">
      <div className="card-body">
        <div className="row align-items-center g-3">
          <div className="col-auto">
            <img
              src={patient.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
              alt={patient.firstName}
              className="rounded-circle"
              style={{ width: 72, height: 72, objectFit: 'cover' }}
            />
          </div>
          <div className="col">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <h3 className="mb-0">
                {patient.firstName} {patient.lastName}
              </h3>
              {patient.age !== null && (
                <span className="badge ms-pill-neutral">
                  {patient.age} {t('yearsOld')}
                </span>
              )}
              {patient.bloodType && (
                <span className="badge ms-pill-danger">{patient.bloodType}</span>
              )}
              {patient.insuranceRegime && (
                <span className="badge ms-pill-neutral">{patient.insuranceRegime}</span>
              )}
            </div>
            <div className="small text-dark mb-2">
              <strong>{t('documentNumber')}</strong>{' '}
              {translateDynamic(
                `user.documentType.${patient.documentType.toLowerCase()}`,
                patient.documentType
              )}{' '}
              {patient.documentNumber} &bull; <strong>{t('phone')}</strong> {patient.phoneNumber}{' '}
              &bull; <strong>{t('email')}</strong> {patient.email}
            </div>
            <div className="d-flex flex-wrap gap-2">
              {patient.allergies ? (
                <span className="badge ms-pill-danger p-2">
                  <i className="bi bi-exclamation-triangle-fill me-1" />
                  {t('allergies')}: {patient.allergies}
                </span>
              ) : (
                <span className="badge ms-pill-primary p-2">{t('noKnownAllergies')}</span>
              )}
              {patient.chronicConditions && (
                <span className="badge ms-pill-neutral p-2">
                  <i className="bi bi-heart-pulse me-1" />
                  {t('chronicConditions')}: {patient.chronicConditions}
                </span>
              )}
            </div>
          </div>
          {actions && <div className="col-12 col-md-auto">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
