import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { messagingService } from '../../services/messagingService';
import type {
  MessageCategory,
  MessageThreadDetailDto,
  MessageThreadStatus,
  MessageThreadSummaryDto,
} from '../../types/enterprise';
import type { UserSummary } from '../../types/user';
import { formatDateTime } from '../../utils/formatters';

const STATUS_BADGE: Record<MessageThreadStatus, string> = {
  OPEN: 'ms-pill-aqua-soft',
  ANSWERED: 'ms-pill-primary',
  CLOSED: 'ms-pill-danger-soft',
};

export function MessagesPage() {
  const { user, role } = useAuth();
  const { language, t, translateDynamic } = useLanguage();

  const [threads, setThreads] = useState<MessageThreadSummaryDto[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<MessageThreadDetailDto | null>(null);
  const [doctors, setDoctors] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [replyBody, setReplyBody] = useState('');

  const [showNewModal, setShowNewModal] = useState(false);
  const [category, setCategory] = useState<MessageCategory>('CLINICAL_QUESTION');
  const [assignedStaffId, setAssignedStaffId] = useState<string>('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const loadThreads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await messagingService.getThreads();
      setThreads(list);
      if (role === 'ROLE_PATIENT') {
        const docs = await messagingService.getDoctors();
        setDoctors(docs);
      }
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [role, t, translateDynamic]);

  useEffect(() => {
    void loadThreads();
  }, [loadThreads]);

  const handleSelectThread = async (threadId: number) => {
    setError(null);
    try {
      const detail = await messagingService.getThreadDetail(threadId);
      setSelectedDetail(detail);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  const handleCreateThread = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await messagingService.createThread({
        category,
        assignedStaffId:
          category === 'CLINICAL_QUESTION' && assignedStaffId ? Number(assignedStaffId) : null,
        subject,
        body,
      });
      setShowNewModal(false);
      setSubject('');
      setBody('');
      setSelectedDetail(created);
      await loadThreads();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDetail || !replyBody.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const updated = await messagingService.reply(selectedDetail.thread.id, replyBody);
      setReplyBody('');
      setSelectedDetail(updated);
      await loadThreads();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseThread = async () => {
    if (!selectedDetail) return;
    setSubmitting(true);
    try {
      await messagingService.closeThread(selectedDetail.thread.id);
      const refreshed = await messagingService.getThreadDetail(selectedDetail.thread.id);
      setSelectedDetail(refreshed);
      await loadThreads();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && threads.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container-fluid px-lg-3 mt-2 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <h1 className="mb-0">{t('secureMessagingTitle')}</h1>
        {role === 'ROLE_PATIENT' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowNewModal(true)}
          >
            <i className="bi bi-pencil-square me-2" />
            {t('newMessageButton')}
          </button>
        )}
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />

      <div className="row g-3 ms-animate-fade-up">
        <div className="col-lg-5">
          {threads.length === 0 ? (
            <EmptyState message={t('noMessagesThreads')} />
          ) : (
            <div className="list-group list-group-flush">
              {threads.map((th) => {
                const isActive = selectedDetail?.thread.id === th.id;
                return (
                  <button
                    type="button"
                    key={th.id}
                    onClick={() => void handleSelectThread(th.id)}
                    className={`list-group-item list-group-item-action ms-thread-item ${
                      isActive ? 'active' : ''
                    }`}
                  >
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <strong className="text-truncate">{th.subject}</strong>
                      <span
                        className={`badge ${STATUS_BADGE[th.status] ?? 'ms-pill-neutral'}`}
                      >
                        {translateDynamic(`message.status.${th.status}`, th.status)}
                      </span>
                    </div>
                    <div className="small mt-2">
                      <span className="badge ms-pill-neutral me-2">
                        {translateDynamic(`message.category.${th.category}`, th.category)}
                      </span>
                      <span className={isActive ? 'text-white-50' : 'text-muted'}>
                        {t('estimatedSlaLabel')} {th.estimatedResponseHours}
                        {t('hoursShort')}
                      </span>
                    </div>
                    <small className={`d-block mt-2 ${isActive ? 'text-white-50' : 'text-muted'}`}>
                      {th.patient.firstName} {th.patient.lastName}
                      {th.assignedStaff
                        ? ` → ${th.assignedStaff.firstName} ${th.assignedStaff.lastName}`
                        : ''}
                      {' · '}
                      {formatDateTime(th.updatedAt, language)}
                    </small>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="col-lg-7">
          {!selectedDetail ? (
            <div className="card h-100">
              <div className="card-body text-center text-muted py-5 d-flex flex-column align-items-center justify-content-center">
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                  style={{ width: 64, height: 64, backgroundColor: 'var(--ms-mint-soft)' }}
                >
                  <i className="bi bi-chat-dots fs-3 text-success" />
                </div>
                <p className="mb-0">{t('selectThreadHint')}</p>
              </div>
            </div>
          ) : (
            <div className="card h-100">
              <div className="card-header d-flex justify-content-between align-items-center gap-2">
                <div>
                  <h5 className="mb-0">{selectedDetail.thread.subject}</h5>
                  <small className="text-muted">
                    {translateDynamic(
                      `message.category.${selectedDetail.thread.category}`,
                      selectedDetail.thread.category
                    )}{' '}
                    · {t('estimatedSlaLabel')} {selectedDetail.thread.estimatedResponseHours}
                    {t('hoursShort')}
                  </small>
                </div>
                {selectedDetail.thread.status !== 'CLOSED' && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger"
                    disabled={submitting}
                    onClick={() => void handleCloseThread()}
                  >
                    {t('closeThreadButton')}
                  </button>
                )}
              </div>
              <div
                className="card-body d-flex flex-column gap-3"
                style={{ maxHeight: 450, overflowY: 'auto', backgroundColor: 'var(--ms-surface-soft)' }}
              >
                {selectedDetail.messages.map((msg) => {
                  const isMine = user?.id === msg.sender.id;
                  return (
                    <div
                      key={msg.id}
                      className={`ms-chat-bubble ${
                        isMine ? 'ms-chat-bubble--mine' : 'ms-chat-bubble--other'
                      }`}
                    >
                      <div className="d-flex justify-content-between gap-3 small text-muted mb-1">
                        <strong className="text-dark">
                          {msg.sender.firstName} {msg.sender.lastName}
                        </strong>
                        <span>{formatDateTime(msg.createdAt, language)}</span>
                      </div>
                      <p className="mb-0 small" style={{ whiteSpace: 'pre-wrap' }}>
                        {msg.body}
                      </p>
                    </div>
                  );
                })}
              </div>
              {selectedDetail.thread.status !== 'CLOSED' && (
                <div className="card-footer">
                  <form onSubmit={handleReply} className="d-flex gap-2">
                    <input
                      type="text"
                      className="form-control"
                      placeholder={t('replyPlaceholder')}
                      value={replyBody}
                      onChange={(e) => setReplyBody(e.target.value)}
                      maxLength={2000}
                      required
                    />
                    <button type="submit" className="btn btn-primary px-4" disabled={submitting}>
                      <i className="bi bi-send-fill me-1" />
                      {t('sendMessageButton')}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showNewModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(16, 28, 33, 0.55)', backdropFilter: 'blur(4px)' }}
          onClick={() => !submitting && setShowNewModal(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('newMessageButton')}</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowNewModal(false)}
                />
              </div>
              <form onSubmit={handleCreateThread}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">{t('messageCategoryLabel')}</label>
                    <select
                      className="form-select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as MessageCategory)}
                    >
                      <option value="CLINICAL_QUESTION">
                        {t('message.category.CLINICAL_QUESTION')}
                      </option>
                      <option value="AUTHORIZATION_INQUIRY">
                        {t('message.category.AUTHORIZATION_INQUIRY')}
                      </option>
                      <option value="ADMINISTRATIVE_SUPPORT">
                        {t('message.category.ADMINISTRATIVE_SUPPORT')}
                      </option>
                    </select>
                  </div>
                  {category === 'CLINICAL_QUESTION' && (
                    <div className="mb-3">
                      <label className="form-label">{t('assignDoctorOptional')}</label>
                      <select
                        className="form-select"
                        value={assignedStaffId}
                        onChange={(e) => setAssignedStaffId(e.target.value)}
                      >
                        <option value="">--</option>
                        {doctors.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.firstName} {d.lastName}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  <div className="mb-3">
                    <label className="form-label">{t('subjectLabel')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      maxLength={180}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('messageBodyLabel')}</label>
                    <textarea
                      className="form-control"
                      rows={4}
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      maxLength={2000}
                      required
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={submitting}
                    onClick={() => setShowNewModal(false)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? t('loading') : t('sendMessageButton')}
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
