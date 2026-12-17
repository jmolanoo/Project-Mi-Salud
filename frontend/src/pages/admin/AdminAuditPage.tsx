import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { Pagination } from '../../components/common/Pagination';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { adminService } from '../../services/adminService';
import { extractErrorCode } from '../../services/apiClient';
import type { AuditLogPageResponse } from '../../types/enterprise';
import { formatDateTime } from '../../utils/formatters';

export function AdminAuditPage() {
  const { language, t, translateDynamic } = useLanguage();
  const [actionFilter, setActionFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');
  const [appliedAction, setAppliedAction] = useState('');
  const [appliedResource, setAppliedResource] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AuditLogPageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.getAuditLogs(appliedAction, appliedResource, page, 25);
      setData(res);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [appliedAction, appliedResource, page, t, translateDynamic]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleFilter = (e: FormEvent) => {
    e.preventDefault();
    setPage(0);
    setAppliedAction(actionFilter.trim());
    setAppliedResource(resourceFilter.trim());
  };

  if (loading && !data) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <h1 className="mb-3">{t('adminAuditTitle')}</h1>
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

      <form onSubmit={handleFilter} className="row g-2 mb-3">
        <div className="col-md-5">
          <input
            type="text"
            className="form-control"
            placeholder={t('filterActionPlaceholder')}
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          />
        </div>
        <div className="col-md-5">
          <input
            type="text"
            className="form-control"
            placeholder={t('filterResourcePlaceholder')}
            value={resourceFilter}
            onChange={(e) => setResourceFilter(e.target.value)}
          />
        </div>
        <div className="col-md-2">
          <button type="submit" className="btn btn-primary w-100">
            {t('aplicate')}
          </button>
        </div>
      </form>

      {!data || data.content.length === 0 ? (
        <EmptyState message={t('noAppointments')} />
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-sm table-striped align-middle">
              <thead>
                <tr>
                  <th>{t('auditTimestampLabel')}</th>
                  <th>{t('auditUserRoleLabel')}</th>
                  <th>{t('auditActionLabel')}</th>
                  <th>{t('auditResourceLabel')}</th>
                  <th>{t('auditIpStatusLabel')}</th>
                </tr>
              </thead>
              <tbody>
                {data.content.map((log) => (
                  <tr key={log.id}>
                    <td className="text-nowrap">{formatDateTime(log.timestamp, language)}</td>
                    <td>
                      <div>{log.userFullName || '-'}</div>
                      <small className="text-muted">
                        {log.role} {log.userId ? `(#${log.userId})` : ''}
                      </small>
                    </td>
                    <td>
                      <code>{log.action}</code>
                    </td>
                    <td>
                      <div>
                        <strong>{log.resourceType}</strong>
                        {log.resourceId ? ` #${log.resourceId}` : ''}
                      </div>
                      <small className="text-muted">{log.requestPath}</small>
                    </td>
                    <td>
                      <span
                        className={`badge me-1 ${
                          log.httpStatus >= 400 ? 'text-bg-danger' : 'text-bg-success'
                        }`}
                      >
                        {log.httpStatus}
                      </span>
                      <small className="text-muted">{log.ipAddress}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={data.currentPage}
            totalPages={data.totalPages}
            onPageChange={(nextPage) => setPage(nextPage)}
          />
        </>
      )}
    </div>
  );
}
