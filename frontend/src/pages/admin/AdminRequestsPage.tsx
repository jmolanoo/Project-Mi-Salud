import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import type { ScheduleBlockDto } from '../../types/appointment';
import type { ScheduleBlockStatus } from '../../types/common';
import { formatDate, formatTime } from '../../utils/formatters';

type FilterTab = 'ALL' | ScheduleBlockStatus;

const STATUS_BADGE: Record<ScheduleBlockStatus, string> = {
  PENDING: 'ms-pill-aqua-soft',
  APPROVED: 'ms-pill-primary',
  REJECTED: 'ms-pill-danger',
  CANCELED: 'ms-pill-danger-soft',
};

export function AdminRequestsPage() {
  const { language, t, translateDynamic } = useLanguage();

  const [filter, setFilter] = useState<FilterTab>('PENDING');
  const [blocks, setBlocks] = useState<ScheduleBlockDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [reviewTarget, setReviewTarget] = useState<{
    block: ScheduleBlockDto;
    action: 'approve' | 'reject';
  } | null>(null);
  const [reviewNotes, setReviewNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadBlocks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminService.getScheduleBlocks(filter === 'ALL' ? undefined : filter);
      setBlocks(data);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [filter, t, translateDynamic]);

  useEffect(() => {
    void loadBlocks();
  }, [loadBlocks]);

  const handleConfirmReview = async () => {
    if (!reviewTarget) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      if (reviewTarget.action === 'approve') {
        await adminService.approveScheduleBlock(reviewTarget.block.id, reviewNotes);
        setSuccess(t('blockApprovedSuccess'));
      } else {
        await adminService.rejectScheduleBlock(reviewTarget.block.id, reviewNotes);
        setSuccess(t('blockRejectedSuccess'));
      }
      setReviewTarget(null);
      setReviewNotes('');
      await loadBlocks();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && blocks.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <h1 className="mb-3">{t('adminRequestsTitle')}</h1>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ul className="nav nav-tabs mb-3">
        {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as FilterTab[]).map((tab) => (
          <li className="nav-item" key={tab}>
            <button
              type="button"
              className={`nav-link ${filter === tab ? 'active' : ''}`}
              onClick={() => setFilter(tab)}
            >
              {tab === 'ALL'
                ? t('allStatuses')
                : translateDynamic(`block.status.${tab}`, tab)}
            </button>
          </li>
        ))}
      </ul>

      {blocks.length === 0 ? (
        <EmptyState message={t('noAppointments')} />
      ) : (
        <div className="row g-3">
          {blocks.map((block) => (
            <div className="col-md-6" key={block.id}>
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <h5 className="mb-0">
                        {block.doctor.firstName} {block.doctor.lastName}
                      </h5>
                      <small className="text-muted">
                        {block.doctor.medicalSpecialty
                          ? translateDynamic(
                              `appointment.type.${block.doctor.medicalSpecialty}`,
                              block.doctor.medicalSpecialty
                            )
                          : ''}{' '}
                        {block.doctor.medicalLicenseNumber
                          ? `· ${block.doctor.medicalLicenseNumber}`
                          : ''}
                      </small>
                    </div>
                    <span className={`badge ${STATUS_BADGE[block.status] ?? 'ms-pill-neutral'}`}>
                      {translateDynamic(`block.status.${block.status}`, block.status)}
                    </span>
                  </div>

                  <p className="mb-1">
                    <strong>{t('blockTypeLabel')}:</strong>{' '}
                    {translateDynamic(`block.type.${block.blockType}`, block.blockType)}
                  </p>
                  <p className="mb-1">
                    <strong>{t('date')}</strong> {formatDate(block.startDate, language)} —{' '}
                    {formatDate(block.endDate, language)}{' '}
                    {block.startTime && block.endTime
                      ? `(${formatTime(block.startTime)} - ${formatTime(block.endTime)})`
                      : `(${t('fullDayLabel')})`}
                  </p>
                  <p className="mb-2">{block.reason}</p>

                  {block.affectedScheduledCount > 0 && (
                    <div className="alert alert-warning py-1 px-2 small mb-2">
                      {t('affectedAppointmentsWarning')} {block.affectedScheduledCount}
                    </div>
                  )}

                  {block.reviewNotes && (
                    <small className="text-muted d-block mb-2">{block.reviewNotes}</small>
                  )}

                  {block.status === 'PENDING' && (
                    <div className="d-flex gap-2 mt-2">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setReviewNotes('');
                          setReviewTarget({ block, action: 'approve' });
                        }}
                      >
                        {t('approveBlock')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          setReviewNotes('');
                          setReviewTarget({ block, action: 'reject' });
                        }}
                      >
                        {t('rejectBlock')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {reviewTarget && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => !submitting && setReviewTarget(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {reviewTarget.action === 'approve' ? t('approveBlock') : t('rejectBlock')}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setReviewTarget(null)}
                />
              </div>
              <div className="modal-body">
                <p className="mb-2">
                  <strong>
                    {reviewTarget.block.doctor.firstName} {reviewTarget.block.doctor.lastName}
                  </strong>{' '}
                  ({formatDate(reviewTarget.block.startDate, language)} —{' '}
                  {formatDate(reviewTarget.block.endDate, language)})
                </p>
                <label className="form-label">{t('reviewNotesOptional')}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  maxLength={500}
                />
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={submitting}
                  onClick={() => setReviewTarget(null)}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className={`btn ${reviewTarget.action === 'approve' ? 'btn-primary' : 'btn-danger'}`}
                  disabled={submitting}
                  onClick={() => void handleConfirmReview()}
                >
                  {submitting
                    ? t('loading')
                    : reviewTarget.action === 'approve'
                      ? t('approveBlock')
                      : t('rejectBlock')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
