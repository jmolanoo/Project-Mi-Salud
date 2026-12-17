import { type FormEvent, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { documentService } from '../../services/documentService';
import { medicalStaffService } from '../../services/medicalStaffService';
import { patientService } from '../../services/patientService';
import type { DocumentDto, ResultClinicalStatus } from '../../types/document';
import { formatDateTime } from '../../utils/formatters';
import { PdfThumbnail } from './PdfThumbnail';

const STATUS_BADGE: Record<ResultClinicalStatus, string> = {
  UNREVIEWED: 'ms-pill-neutral',
  NORMAL: 'ms-pill-primary',
  ABNORMAL: 'ms-pill-danger-soft',
  CRITICAL: 'ms-pill-danger',
};

interface DocumentCardProps {
  document: DocumentDto;
  canReview?: boolean;
  onUpdated?: (updated: DocumentDto) => void;
}

export function DocumentCard({
  document: docProp,
  canReview = false,
  onUpdated,
}: DocumentCardProps) {
  const { role } = useAuth();
  const { language, t, translateDynamic } = useLanguage();
  const [doc, setDoc] = useState<DocumentDto>(docProp);
  const [opening, setOpening] = useState(false);

  const [showReview, setShowReview] = useState(false);
  const [clinicalStatus, setClinicalStatus] = useState<ResultClinicalStatus>(
    doc.clinicalStatus || 'NORMAL'
  );
  const [doctorComment, setDoctorComment] = useState(doc.doctorComment ?? '');
  const [savingReview, setSavingReview] = useState(false);

  const handleView = async () => {
    setOpening(true);
    try {
      await documentService.openDocumentInNewTab(doc.id);
      if (role === 'ROLE_PATIENT' && !doc.readByPatientAt) {
        try {
          const updated = await patientService.markDocumentRead(doc.id);
          setDoc(updated);
          onUpdated?.(updated);
        } catch {
          // download endpoint also sets readByPatientAt
        }
      }
    } finally {
      setOpening(false);
    }
  };

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      const updated = await medicalStaffService.reviewDocument(
        doc.id,
        clinicalStatus,
        doctorComment
      );
      setDoc(updated);
      onUpdated?.(updated);
      setShowReview(false);
    } finally {
      setSavingReview(false);
    }
  };

  const statusKey = doc.clinicalStatus || 'UNREVIEWED';

  return (
    <div className="card h-100 ms-hover-lift">
      <div className="card-body d-flex flex-column">
        <PdfThumbnail documentId={doc.id} />
        <div className="d-flex justify-content-between align-items-start gap-2 mt-3">
          <h5 className="card-title mb-0">{doc.name}</h5>
          <span className={`badge ${STATUS_BADGE[statusKey] ?? 'ms-pill-neutral'}`}>
            {translateDynamic(`result.status.${statusKey}`, statusKey)}
          </span>
        </div>
        <p className="card-text small text-muted mt-1 mb-1">
          <i className="bi bi-clock me-1" />
          {formatDateTime(doc.uploadDate, language)}
        </p>
        <p className="card-text small mb-2">
          <strong>{t('uploadBy')}</strong> {doc.uploadBy.firstName} {doc.uploadBy.lastName}
        </p>

        {doc.doctorComment && (
          <div className="alert alert-light border py-2 px-3 small mb-2">
            <strong>{t('doctorCommentLabel')}:</strong> {doc.doctorComment}
          </div>
        )}

        {doc.readByPatientAt && (
          <div className="small text-success mb-2 fw-medium">
            <i className="bi bi-check2-all me-1" />
            {t('readByPatientLabel')} {formatDateTime(doc.readByPatientAt, language)}
          </div>
        )}

        <div className="mt-auto pt-2 border-top d-flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={opening}
            onClick={() => void handleView()}
          >
            <i className="bi bi-eye me-1" />
            {t('watch')}
          </button>
          {(canReview || role === 'ROLE_MEDICAL_STAFF') && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm"
              onClick={() => {
                setClinicalStatus(
                  doc.clinicalStatus && doc.clinicalStatus !== 'UNREVIEWED'
                    ? doc.clinicalStatus
                    : 'NORMAL'
                );
                setDoctorComment(doc.doctorComment ?? '');
                setShowReview(true);
              }}
            >
              <i className="bi bi-clipboard-check me-1" />
              {t('reviewResultButton')}
            </button>
          )}
        </div>
      </div>

      {showReview && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(16, 28, 33, 0.55)', backdropFilter: 'blur(4px)' }}
          onClick={() => !savingReview && setShowReview(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('reviewResultTitle')}</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowReview(false)}
                />
              </div>
              <form onSubmit={handleSaveReview}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">{t('clinicalStatusLabel')}</label>
                    <select
                      className="form-select"
                      value={clinicalStatus}
                      onChange={(e) => setClinicalStatus(e.target.value as ResultClinicalStatus)}
                    >
                      <option value="NORMAL">{t('result.status.NORMAL')}</option>
                      <option value="ABNORMAL">{t('result.status.ABNORMAL')}</option>
                      <option value="CRITICAL">{t('result.status.CRITICAL')}</option>
                    </select>
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('doctorCommentLabel')}</label>
                    <textarea
                      className="form-control"
                      rows={3}
                      value={doctorComment}
                      onChange={(e) => setDoctorComment(e.target.value)}
                      maxLength={1500}
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={savingReview}
                    onClick={() => setShowReview(false)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={savingReview}>
                    {savingReview ? t('loading') : t('saveChanges')}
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
