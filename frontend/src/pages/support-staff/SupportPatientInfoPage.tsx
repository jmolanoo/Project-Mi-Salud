import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppointmentCard } from '../../components/common/AppointmentCard';
import { AppointmentDetailModal } from '../../components/common/AppointmentDetailModal';
import { ClinicalAlertBanner } from '../../components/common/ClinicalAlertBanner';
import { ClinicalProfileModal } from '../../components/common/ClinicalProfileModal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderCard } from '../../components/common/OrderCard';
import { OrderDetailModal } from '../../components/common/OrderDetailModal';
import { PatientHistorySection } from '../../components/common/PatientHistorySection';
import { StatusAlert } from '../../components/common/StatusAlert';
import { UploadDocumentCard } from '../../components/common/UploadDocumentCard';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { supportStaffService } from '../../services/supportStaffService';
import type { AppointmentDto } from '../../types/appointment';
import type { DocumentType, MedicalSpecialty } from '../../types/common';
import type { PatientClinicalSummaryDto } from '../../types/document';
import type { UpdateClinicalProfilePayload } from '../../types/user';
import type { OrderDto } from '../../types/order';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';

export function SupportPatientInfoPage() {
  const { id } = useParams();
  const patientId = Number(id);
  const { language, t, translateDynamic } = useLanguage();

  const [summary, setSummary] = useState<PatientClinicalSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showClinicalModal, setShowClinicalModal] = useState(false);

  // Edit contact state
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [department, setDepartment] = useState('');
  const [city, setCity] = useState('');
  const [showUpdateModal, setShowUpdateModal] = useState(false);

  // Authorize / Reject order modals
  const [authorizeTarget, setAuthorizeTarget] = useState<OrderDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<OrderDto | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Cancel patient scheduled appointment modal
  const [cancelTarget, setCancelTarget] = useState<AppointmentDto | null>(null);
  const [detailAppointment, setDetailAppointment] = useState<AppointmentDto | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderDto | null>(null);

  // Schedule appointment modal for patient
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [specialty, setSpecialty] = useState<MedicalSpecialty>('GENERAL');
  const [availableOrders, setAvailableOrders] = useState<OrderDto[]>([]);
  const [availableAppointments, setAvailableAppointments] = useState<AppointmentDto[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await supportStaffService.getPatientInformation(patientId, 0, 3);
      setSummary(res);
      setEmail(res.patient.email);
      setPhoneNumber(res.patient.phoneNumber);
      setAddress(res.patient.address);
      setDepartment(res.patient.department);
      setCity(res.patient.city);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [patientId, t, translateDynamic]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleUploadDocument = async (documentType: DocumentType, file: File) => {
    await supportStaffService.uploadPatientDocument(patientId, documentType, file);
    setSuccess(t('documentUploadedSuccess'));
    await loadSummary();
  };

  const handleSaveClinicalProfile = async (payload: UpdateClinicalProfilePayload) => {
    await supportStaffService.updateClinicalProfile(Number(patientId), payload);
    setSuccess(t('clinicalProfileUpdated'));
    await loadSummary();
  };

  const handleConfirmUpdate = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await supportStaffService.updatePatient(patientId, {
        email,
        phoneNumber,
        address,
        department,
        city,
      });
      setShowUpdateModal(false);
      setSuccess(t('patientUpdatedSuccess'));
      await loadSummary();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAuthorize = async () => {
    if (!authorizeTarget) return;
    setSubmitting(true);
    setError(null);
    try {
      await supportStaffService.authorizeOrder(authorizeTarget.id);
      setAuthorizeTarget(null);
      setSuccess(t('orderAuthorizedSuccess'));
      await loadSummary();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget || !rejectionReason.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await supportStaffService.rejectOrder(rejectTarget.id, rejectionReason);
      setRejectTarget(null);
      setRejectionReason('');
      setSuccess(t('orderRejectedSuccess'));
      await loadSummary();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancelAppointment = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    setError(null);
    try {
      await supportStaffService.cancelAppointmentForPatient(patientId, cancelTarget.id);
      setCancelTarget(null);
      await loadSummary();
    } catch (err) {
      setCancelTarget(null);
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const loadAvailableForSpecialty = async (nextSpecialty: MedicalSpecialty) => {
    setSpecialty(nextSpecialty);
    setScheduleError(null);
    setAvailableOrders([]);
    setAvailableAppointments([]);
    setSelectedOrderId('');
    setSelectedAppointmentId('');
    try {
      const res = await supportStaffService.getAvailableAppointmentsForPatient(
        patientId,
        nextSpecialty
      );
      setAvailableOrders(res.authorizedOrders);
      setAvailableAppointments(res.appointments);
      if (res.authorizedOrders.length > 0) {
        setSelectedOrderId(String(res.authorizedOrders[0].id));
      }
      if (res.appointments.length > 0) {
        setSelectedAppointmentId(String(res.appointments[0].id));
      }
    } catch (err) {
      setScheduleError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  const handleOpenScheduleModal = () => {
    setShowScheduleModal(true);
    void loadAvailableForSpecialty('GENERAL');
  };

  const handleScheduleForPatient = async () => {
    if (!selectedAppointmentId) return;
    setSubmitting(true);
    setScheduleError(null);
    try {
      await supportStaffService.scheduleAppointmentForPatient(
        patientId,
        Number(selectedAppointmentId),
        selectedOrderId ? Number(selectedOrderId) : null
      );
      setShowScheduleModal(false);
      setSuccess(t('appointmentScheduledSuccess'));
      await loadSummary();
    } catch (err) {
      setScheduleError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !summary) {
    return <LoadingSpinner />;
  }

  const { patient } = summary;

  return (
    <div className="container mt-5">
      <h2>{t('patientInformation')}</h2>
      <hr />
      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ClinicalAlertBanner
        patient={patient}
        actions={
          <button
            type="button"
            className="btn btn-sm btn-outline-primary"
            onClick={() => setShowClinicalModal(true)}
          >
            {t('editClinicalData')}
          </button>
        }
      />

      <div className="row mb-3">
        <div className="col-md-3">
          <img
            src={patient.profilePicturePath || '/profile-pictures/profile-picture-default.png'}
            alt={patient.firstName}
            className="img-fluid rounded-circle profile-avatar-lg mb-3"
          />
          <p className="card-text mb-3">
            <strong>{t('patientName')}</strong> {patient.firstName} {patient.lastName}
            <br />
            <strong>{t('documentType')}</strong>{' '}
            {translateDynamic(
              `user.documentType.${patient.documentType.toLowerCase()}`,
              patient.documentType
            )}
            <br />
            <strong>{t('documentNumber')}</strong> {patient.documentNumber}
            <br />
            <strong>{t('gender')}</strong>{' '}
            {translateDynamic(`user.gender.${patient.gender}`, patient.gender)}
            <br />
            <strong>{t('phone')}</strong> {patient.phoneNumber}
            <br />
            <strong>{t('email')}</strong> {patient.email}
          </p>
        </div>

        <div className="col-md-4">
          <div className="card mb-3">
            <div className="card-body">
              <h2>{t('scheduleAnAppointmentForPatient')}</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenScheduleModal}
              >
                {t('scheduleAnAppointment')}
              </button>
            </div>
          </div>

          <UploadDocumentCard onUpload={handleUploadDocument} />
        </div>

        <div className="col-md-5">
          <div className="card">
            <div className="card-body">
              <h2 className="mb-2">{t('editPatientInformation')}</h2>
              <div className="mb-3">
                <label htmlFor="email" className="form-label">
                  {t('email')}
                </label>
                <input
                  id="email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="phoneNumber" className="form-label">
                  {t('phone')}
                </label>
                <input
                  id="phoneNumber"
                  type="text"
                  className="form-control"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label htmlFor="address" className="form-label">
                  {t('address')}
                </label>
                <input
                  id="address"
                  type="text"
                  className="form-control"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </div>
              <div className="row mb-3">
                <div className="col-md-6">
                  <label htmlFor="department" className="form-label">
                    {t('department')}
                  </label>
                  <input
                    id="department"
                    type="text"
                    className="form-control"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label htmlFor="city" className="form-label">
                    {t('city')}
                  </label>
                  <input
                    id="city"
                    type="text"
                    className="form-control"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowUpdateModal(true)}
              >
                {t('saveChanges')}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Patient scheduled appointments */}
      <div className="row g-3 mb-3">
        <hr />
        <h2 className="my-3">{t('scheduledAppointmentsTitle')}</h2>
        {summary.scheduledAppointments.length === 0 ? (
          <EmptyState message={t('noAppointments')} imageWidth={220} />
        ) : (
          summary.scheduledAppointments.map((appt) => (
            <div className="col-md-6 col-xl-4" key={appt.id}>
              <AppointmentCard
                appointment={appt}
                titlePrefix={t('appointmentFor')}
                compact
                actions={
                  <div className="d-flex flex-wrap gap-2 w-100 justify-content-between">
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => setDetailAppointment(appt)}
                    >
                      {t('moreDetails')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => setCancelTarget(appt)}
                    >
                      {t('cancel')}
                    </button>
                  </div>
                }
              />
            </div>
          ))
        )}
      </div>

      <div className="row g-3">
        <hr />
        <h2 className="my-3">{t('ordersToAuthorizePatient')}</h2>
        {summary.pendingOrders.length === 0 ? (
          <EmptyState message={t('noOrdersAwaiting')} imageWidth={250} />
        ) : (
          summary.pendingOrders.map((order) => (
            <div className="col-md-6 col-xl-4" key={order.id}>
              <OrderCard
                order={order}
                showStatus
                compact
                onViewDetails={() => setDetailOrder(order)}
                actions={
                  <div className="d-flex gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      onClick={() => setAuthorizeTarget(order)}
                    >
                      {t('authorize')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        setRejectionReason('');
                        setRejectTarget(order);
                      }}
                    >
                      {t('reject')}
                    </button>
                  </div>
                }
              />
            </div>
          ))
        )}
      </div>

      <div className="row mb-3">
        <hr />
        <h2>{t('patientHistory')}</h2>
      </div>

      <PatientHistorySection
        finishedAppointments={summary.finishedAppointments}
        completedOrders={summary.completedOrders}
        documents={summary.documents.content}
        encounters={summary.encounters}
        appointmentsHeading={t('lastAppointments')}
        ordersHeading={t('lastOrders')}
        resultsHeading={t('lastResults')}
      />

      <ClinicalProfileModal
        show={showClinicalModal}
        patient={patient}
        onClose={() => setShowClinicalModal(false)}
        onSave={handleSaveClinicalProfile}
      />

      <ConfirmModal
        show={showUpdateModal}
        title={t('confirmEditTitle')}
        submitting={submitting}
        onCancel={() => setShowUpdateModal(false)}
        onConfirm={() => void handleConfirmUpdate()}
      >
        <p>{t('confirmEditMessage')}</p>
        <p>
          <strong>{t('patient')}</strong> {patient.firstName} {patient.lastName}
        </p>
        <p className="mb-0">
          <strong>ID:</strong> {patient.id}
        </p>
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(authorizeTarget)}
        title={t('confirmAuthorization')}
        submitting={submitting}
        onCancel={() => setAuthorizeTarget(null)}
        onConfirm={() => void handleConfirmAuthorize()}
      >
        {authorizeTarget && (
          <>
            <p>{t('areYouSureAuthorize')}</p>
            <p>
              <strong>{t('orderId')}</strong> {authorizeTarget.id}
            </p>
            <p>
              <strong>{t('description')}</strong> {authorizeTarget.description}
            </p>
            <p className="mb-0">
              <strong>{t('orderBy')}</strong> {authorizeTarget.doctor.firstName}{' '}
              {authorizeTarget.doctor.lastName}
            </p>
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(rejectTarget)}
        title={t('rejectOrderTitle')}
        confirmVariant="danger"
        submitting={submitting || !rejectionReason.trim()}
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => void handleConfirmReject()}
      >
        <div className="mb-2">
          <label htmlFor="supportPatientRejectReason" className="form-label">
            <strong>{t('rejectionReason')}</strong>
          </label>
          <textarea
            id="supportPatientRejectReason"
            className="form-control"
            rows={3}
            placeholder={t('rejectionReasonPlaceholder')}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            required
          />
        </div>
      </ConfirmModal>

      <ConfirmModal
        show={Boolean(cancelTarget)}
        title={t('confirmCancel')}
        confirmVariant="danger"
        submitting={submitting}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancelAppointment()}
      >
        <p className="mb-0">{t('cancelAppointment')}</p>
      </ConfirmModal>

      {showScheduleModal && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => setShowScheduleModal(false)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('scheduleAnAppointmentForPatient')}</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setShowScheduleModal(false)}
                />
              </div>
              <div className="modal-body">
                <div className="mb-3">
                  <label className="form-label">{t('typeOfAppointment')}</label>
                  <select
                    className="form-select"
                    value={specialty}
                    onChange={(e) =>
                      void loadAvailableForSpecialty(e.target.value as MedicalSpecialty)
                    }
                  >
                    <option value="GENERAL">{t('generalMedicine')}</option>
                    <option value="DENTISTRY">{t('dentist')}</option>
                    <option value="LABORATORY">{t('lab')}</option>
                    <option value="SPECIALIST">{t('specialist')}</option>
                  </select>
                </div>

                {scheduleError && <div className="alert alert-danger">{scheduleError}</div>}

                {availableOrders.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label">{t('selectOrder')}</label>
                    <select
                      className="form-select"
                      value={selectedOrderId}
                      onChange={(e) => setSelectedOrderId(e.target.value)}
                    >
                      {availableOrders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {translateDynamic(`order.type.${o.orderType}`, o.orderType)} -{' '}
                          {formatDateTime(o.createdAt, language)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {availableAppointments.length > 0 && (
                  <div className="mb-3">
                    <label className="form-label">{t('selectAvailableAppointment')}</label>
                    <select
                      className="form-select"
                      value={selectedAppointmentId}
                      onChange={(e) => setSelectedAppointmentId(e.target.value)}
                    >
                      {availableAppointments.map((appt) => (
                        <option key={appt.id} value={appt.id}>
                          {formatDate(appt.date, language)} {formatTime(appt.time)} -{' '}
                          {appt.doctor.firstName} {appt.doctor.lastName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowScheduleModal(false)}
                >
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting || !selectedAppointmentId}
                  onClick={() => void handleScheduleForPatient()}
                >
                  {t('scheduleAppointment')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      <AppointmentDetailModal
        appointment={detailAppointment}
        onClose={() => setDetailAppointment(null)}
      />

      <OrderDetailModal
        order={detailOrder}
        showAuthorizedBy
        onClose={() => setDetailOrder(null)}
      />
    </div>
  );
}
