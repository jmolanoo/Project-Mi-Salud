import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { DocumentCard } from '../../components/common/DocumentCard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { patientService } from '../../services/patientService';
import type { DocumentType, PageResponse } from '../../types/common';
import type { DocumentDto } from '../../types/document';

export function PatientResultsPage() {
  const { t, translateDynamic } = useLanguage();
  const [selectedType, setSelectedType] = useState<DocumentType | ''>('');
  const [appliedType, setAppliedType] = useState<DocumentType | ''>('');
  const [page, setPage] = useState(0);
  const [pageData, setPageData] = useState<PageResponse<DocumentDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await patientService.getDocuments(appliedType, page, 9);
      setPageData(response);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [appliedType, page, t, translateDynamic]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const handleFilterSubmit = (event: FormEvent) => {
    event.preventDefault();
    setPage(0);
    setAppliedType(selectedType);
  };

  if (loading || !pageData) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <h2 className="mb-4">{t('resultsAndDocuments')}</h2>
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

      <div className="mb-4">
        <form onSubmit={handleFilterSubmit} className="d-flex align-items-center gap-2 flex-wrap">
          <label htmlFor="documentTypeFilter" className="form-label mb-0">
            {t('filterDocuments')}
          </label>
          <select
            id="documentTypeFilter"
            className="form-select"
            style={{ maxWidth: 320 }}
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as DocumentType | '')}
          >
            <option value="">{t('all')}</option>
            <option value="LABORATORY_RESULT">{t('labResults')}</option>
            <option value="DIAGNOSTIC_IMAGE">{t('diagnoticImages')}</option>
            <option value="OTHER">{t('other')}</option>
          </select>
          <button className="btn btn-primary" type="submit">
            {t('aplicate')}
          </button>
        </form>
      </div>

      <div className="row">
        {pageData.content.length === 0 ? (
          <div className="col-12">
            <div className="alert alert-info text-center">
              <img src="/img/logo-1.png" alt="No documents" style={{ width: 150, marginBottom: 15 }} />
              <p className="mb-0">{t('noDocuments')}</p>
            </div>
          </div>
        ) : (
          pageData.content.map((doc) => (
            <div className="col-md-4 mb-4" key={doc.id}>
              <DocumentCard document={doc} />
            </div>
          ))
        )}
      </div>

      <Pagination
        currentPage={pageData.currentPage}
        totalPages={pageData.totalPages}
        onPageChange={(nextPage) => setPage(nextPage)}
      />
    </div>
  );
}
