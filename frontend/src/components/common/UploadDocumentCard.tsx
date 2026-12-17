import { useRef, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import type { DocumentType } from '../../types/common';
import { ConfirmModal } from './ConfirmModal';

interface UploadDocumentCardProps {
  onUpload: (documentType: DocumentType, file: File) => Promise<void>;
}

export function UploadDocumentCard({ onUpload }: UploadDocumentCardProps) {
  const { t } = useLanguage();
  const [documentType, setDocumentType] = useState<DocumentType | ''>('');
  const [file, setFile] = useState<File | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleOpenConfirm = () => {
    if (!documentType || !file) return;
    setShowConfirm(true);
  };

  const handleConfirmUpload = async () => {
    if (!documentType || !file) return;
    setSubmitting(true);
    try {
      await onUpload(documentType, file);
      setDocumentType('');
      setFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setShowConfirm(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="card mb-3">
        <div className="card-body">
          <h2>{t('uploadDocument')}</h2>
          <div className="mb-3">
            <label htmlFor="uploadDocumentType" className="form-label">
              {t('documentType')}
            </label>
            <select
              id="uploadDocumentType"
              className="form-select"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              required
            >
              <option value="" disabled>
                {t('selectDocumentType')}
              </option>
              <option value="DIAGNOSTIC_IMAGE">{t('document.type.DIAGNOSTIC_IMAGE')}</option>
              <option value="LABORATORY_RESULT">{t('document.type.LABORATORY_RESULT')}</option>
              <option value="OTHER">{t('document.type.OTHER')}</option>
            </select>
          </div>
          <div className="mb-3">
            <label htmlFor="uploadDocumentFile" className="form-label">
              {t('file')}
            </label>
            <input
              ref={fileInputRef}
              id="uploadDocumentFile"
              type="file"
              className="form-control"
              accept=".pdf,.png,.jpg,.jpeg"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              required
            />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!documentType || !file}
            onClick={handleOpenConfirm}
          >
            {t('uploadDocumentButton')}
          </button>
        </div>
      </div>

      <ConfirmModal
        show={showConfirm}
        title={t('confirmDocument')}
        submitting={submitting}
        onCancel={() => setShowConfirm(false)}
        onConfirm={() => void handleConfirmUpload()}
      >
        <p>
          <strong>{t('documentType')}</strong>{' '}
          {documentType ? t(`document.type.${documentType}`) : ''}
        </p>
        <p>
          <strong>{t('file')}</strong> {file?.name}
        </p>
        <p className="mb-0">{t('areYouSureDocument')}</p>
      </ConfirmModal>
    </>
  );
}
