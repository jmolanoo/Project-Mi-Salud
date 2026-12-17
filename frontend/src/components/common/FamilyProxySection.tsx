import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { delegationService } from '../../services/delegationService';
import type { PatientClinicalSummaryDto } from '../../types/document';
import type { PatientDelegationsResponse } from '../../types/enterprise';
import { PatientHistorySection } from './PatientHistorySection';
import { StatusAlert } from './StatusAlert';

export function FamilyProxySection() {
  const { t, translateDynamic } = useLanguage();
  const [data, setData] = useState<PatientDelegationsResponse | null>(null);
  const [docType, setDocType] = useState('cc');
  const [docNumber, setDocNumber] = useState('');
  const [relationship, setRelationship] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [familySummary, setFamilySummary] = useState<PatientClinicalSummaryDto | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await delegationService.getDelegations();
      setData(res);
    } catch {
      // ignore initial error
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleGrant = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await delegationService.grantDelegation({
        documentType: docType,
        documentNumber: docNumber,
        relationship,
      });
      setDocNumber('');
      setRelationship('');
      setSuccess(t('delegationGrantedSuccess'));
      await load();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevoke = async (id: number) => {
    setError(null);
    try {
      await delegationService.revokeDelegation(id);
      await load();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  const handleViewSummary = async (grantorId: number) => {
    setError(null);
    try {
      const res = await delegationService.getDelegatedSummary(grantorId);
      setFamilySummary(res);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  return (
    <div className="card mt-4 mb-5">
      <div className="card-header">
        <h2 className="h4 mb-0">{t('familyProxyTitle')}</h2>
        <small className="text-muted">{t('familyProxySubtitle')}</small>
      </div>
      <div className="card-body">
        <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
        <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

        <form onSubmit={handleGrant} className="row g-2 mb-4">
          <div className="col-md-2">
            <select
              className="form-select"
              aria-label={t('documentType')}
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
            >
              <option value="cc">CC</option>
              <option value="ti">TI</option>
              <option value="ce">CE</option>
            </select>
          </div>
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder={t('documentNumber')}
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              required
            />
          </div>
          <div className="col-md-4">
            <input
              type="text"
              className="form-control"
              placeholder={t('relationshipLabel')}
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              maxLength={80}
              required
            />
          </div>
          <div className="col-md-2">
            <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
              {t('grantAccessButton')}
            </button>
          </div>
        </form>

        {data && (
          <div className="row g-3">
            <div className="col-md-6">
              <h5>{t('grantedToOthersLabel')}</h5>
              {data.grantedToOthers.length === 0 ? (
                <p className="text-muted small">{t('noDelegationsLabel')}</p>
              ) : (
                <ul className="list-group">
                  {data.grantedToOthers.map((d) => (
                    <li
                      key={d.id}
                      className="list-group-item d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <strong>
                          {d.delegate.firstName} {d.delegate.lastName}
                        </strong>
                        <div className="small text-muted">
                          {d.relationship} · {d.delegate.documentNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => void handleRevoke(d.id)}
                      >
                        {t('revokeAccessButton')}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="col-md-6">
              <h5>{t('delegatedToMeLabel')}</h5>
              {data.delegatedToMe.length === 0 ? (
                <p className="text-muted small">{t('noDelegationsLabel')}</p>
              ) : (
                <ul className="list-group">
                  {data.delegatedToMe.map((d) => (
                    <li
                      key={d.id}
                      className="list-group-item d-flex justify-content-between align-items-center gap-2"
                    >
                      <div>
                        <strong>
                          {d.grantor.firstName} {d.grantor.lastName}
                        </strong>
                        <div className="small text-muted">
                          {d.relationship} · {d.grantor.documentNumber}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => void handleViewSummary(d.grantor.id)}
                      >
                        {t('viewFamilyHealthButton')}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {familySummary && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => setFamilySummary(null)}
        >
          <div
            className="modal-dialog modal-xl modal-dialog-centered modal-dialog-scrollable"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {familySummary.patient.firstName} {familySummary.patient.lastName} —{' '}
                  {t('familyProxyTitle')}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setFamilySummary(null)}
                />
              </div>
              <div className="modal-body">
                <PatientHistorySection
                  finishedAppointments={familySummary.finishedAppointments}
                  completedOrders={familySummary.completedOrders}
                  documents={familySummary.documents.content}
                  encounters={familySummary.encounters}
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setFamilySummary(null)}
                >
                  {t('close')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
