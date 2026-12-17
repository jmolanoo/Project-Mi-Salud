import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ClinicalAlertBanner } from '../../components/common/ClinicalAlertBanner';
import { ClinicalProfileModal } from '../../components/common/ClinicalProfileModal';
import { ConfirmModal } from '../../components/common/ConfirmModal';
import { DocumentCard } from '../../components/common/DocumentCard';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { OrderCard } from '../../components/common/OrderCard';
import { PatientHistorySection } from '../../components/common/PatientHistorySection';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { clinicalCatalogService } from '../../services/clinicalCatalogService';
import { medicalStaffService } from '../../services/medicalStaffService';
import type { DocumentType, OrderType } from '../../types/common';
import type { PatientClinicalSummaryDto } from '../../types/document';
import type {
  AppointmentSummaryDto,
  CatalogEntryDto,
  SaveEncounterPayload,
} from '../../types/encounter';
import type { OrderItemPayload } from '../../types/order';
import type { UpdateClinicalProfilePayload } from '../../types/user';
import { formatDate, formatTime } from '../../utils/formatters';

type WorkspaceTab = 'soap' | 'orders' | 'history' | 'documents';

const EMPTY_ENCOUNTER: SaveEncounterPayload = {
  systolicBp: null,
  diastolicBp: null,
  heartRate: null,
  respiratoryRate: null,
  temperature: null,
  oxygenSaturation: null,
  weightKg: null,
  heightCm: null,
  chiefComplaint: '',
  currentIllness: '',
  physicalExam: '',
  assessment: '',
  primaryDiagnosisCode: '',
  primaryDiagnosisName: '',
  secondaryDiagnoses: '',
  treatmentPlan: '',
  patientRecommendations: '',
};

const EMPTY_ITEM: OrderItemPayload = {
  itemName: '',
  code: '',
  dosage: '',
  route: 'Oral',
  frequency: '',
  duration: '',
  quantity: 1,
  instructions: '',
};

export function AttendingAppointmentPage() {
  const { id } = useParams();
  const appointmentId = Number(id);
  const navigate = useNavigate();
  const { language, t, translateDynamic } = useLanguage();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('soap');
  const [workspace, setWorkspace] = useState<AppointmentSummaryDto | null>(null);
  const [patientHistory, setPatientHistory] = useState<PatientClinicalSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Encounter SOAP & vitals form
  const [encounterForm, setEncounterForm] = useState<SaveEncounterPayload>(EMPTY_ENCOUNTER);
  const [dirty, setDirty] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [showClinicalModal, setShowClinicalModal] = useState(false);

  // ICD-10 search
  const [icdQuery, setIcdQuery] = useState('');
  const [icdResults, setIcdResults] = useState<CatalogEntryDto[]>([]);

  // Orders & structured items
  const [orderType, setOrderType] = useState<OrderType | ''>('');
  const [description, setDescription] = useState(t('orderMessageTemplate'));
  const [sendDirectlyToAuthorization, setSendDirectlyToAuthorization] = useState(true);
  const [items, setItems] = useState<OrderItemPayload[]>([]);
  const [draftItem, setDraftItem] = useState<OrderItemPayload>(EMPTY_ITEM);
  const [cupsQuery, setCupsQuery] = useState('');
  const [cupsResults, setCupsResults] = useState<CatalogEntryDto[]>([]);
  const [showOrderModal, setShowOrderModal] = useState(false);

  // Document upload
  const [docType, setDocType] = useState<DocumentType | ''>('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docNotes, setDocNotes] = useState('');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const docInputRef = useRef<HTMLInputElement | null>(null);

  // Finish modal
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await medicalStaffService.getAppointmentWorkspace(appointmentId);
      setWorkspace(summary);

      if (summary.encounter) {
        const enc = summary.encounter;
        setEncounterForm({
          systolicBp: enc.systolicBp,
          diastolicBp: enc.diastolicBp,
          heartRate: enc.heartRate,
          respiratoryRate: enc.respiratoryRate,
          temperature: enc.temperature,
          oxygenSaturation: enc.oxygenSaturation,
          weightKg: enc.weightKg,
          heightCm: enc.heightCm,
          chiefComplaint: enc.chiefComplaint ?? '',
          currentIllness: enc.currentIllness ?? '',
          physicalExam: enc.physicalExam ?? '',
          assessment: enc.assessment ?? '',
          primaryDiagnosisCode: enc.primaryDiagnosisCode ?? '',
          primaryDiagnosisName: enc.primaryDiagnosisName ?? '',
          secondaryDiagnoses: enc.secondaryDiagnoses ?? '',
          treatmentPlan: enc.treatmentPlan ?? '',
          patientRecommendations: enc.patientRecommendations ?? '',
        });
      }

      if (summary.appointment.patient) {
        const history = await medicalStaffService.getPatientInformation(
          summary.appointment.patient.id,
          0,
          6
        );
        setPatientHistory(history);
      }
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [appointmentId, t, translateDynamic]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  // Live ICD-10 search
  useEffect(() => {
    if (icdQuery.trim().length < 2) {
      setIcdResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void clinicalCatalogService.searchIcd10(icdQuery).then(setIcdResults).catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [icdQuery]);

  // Live CUPS search
  useEffect(() => {
    if (cupsQuery.trim().length < 2) {
      setCupsResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void clinicalCatalogService.searchCups(cupsQuery).then(setCupsResults).catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [cupsQuery]);

  const isFinalized = workspace?.encounter?.finalized ?? false;

  const saveDraftInternal = useCallback(
    async (silent = false) => {
      if (isFinalized) return;
      setSavingDraft(true);
      try {
        const saved = await medicalStaffService.saveEncounterDraft(appointmentId, encounterForm);
        setWorkspace((prev) => (prev ? { ...prev, encounter: saved } : prev));
        setDirty(false);
        setLastSavedAt(new Date().toLocaleTimeString());
        if (!silent) {
          setSuccess(t('draftSavedSuccess'));
        }
      } catch (err) {
        if (!silent) {
          setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
        }
      } finally {
        setSavingDraft(false);
      }
    },
    [appointmentId, encounterForm, isFinalized, t, translateDynamic]
  );

  // 30s Auto-save while dirty
  useEffect(() => {
    if (!dirty || isFinalized) return;
    const timer = window.setTimeout(() => {
      void saveDraftInternal(true);
    }, 30_000);
    return () => window.clearTimeout(timer);
  }, [dirty, isFinalized, saveDraftInternal]);

  const updateField = <K extends keyof SaveEncounterPayload>(
    key: K,
    value: SaveEncounterPayload[K]
  ) => {
    setEncounterForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const liveBmi = useMemo(() => {
    const w = encounterForm.weightKg;
    const h = encounterForm.heightCm;
    if (!w || !h || w <= 0 || h <= 0) return null;
    const m = h / 100;
    return Math.round((w / (m * m)) * 10) / 10;
  }, [encounterForm.weightKg, encounterForm.heightCm]);

  const highBpAlert =
    (encounterForm.systolicBp ?? 0) >= 140 || (encounterForm.diastolicBp ?? 0) >= 90;

  // Allergy match detection
  const allergyCollision = useMemo(() => {
    const allergiesRaw = patientHistory?.patient.allergies ?? workspace?.appointment.patient?.allergies;
    if (!allergiesRaw) return null;
    const allergyTokens = allergiesRaw
      .toLowerCase()
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 3);

    const candidateTexts = [
      draftItem.itemName.toLowerCase(),
      ...items.map((i) => i.itemName.toLowerCase()),
      description.toLowerCase(),
    ];

    const matched = allergyTokens.filter((token) =>
      candidateTexts.some((text) => text.includes(token))
    );
    return matched.length > 0 ? matched.join(', ') : null;
  }, [patientHistory, workspace, draftItem.itemName, items, description]);

  const handleAddStructuredItem = () => {
    if (!draftItem.itemName.trim()) return;
    setItems((prev) => [...prev, { ...draftItem, itemName: draftItem.itemName.trim() }]);
    setDraftItem(EMPTY_ITEM);
    setCupsQuery('');
    setCupsResults([]);
  };

  const handleConfirmOrder = async () => {
    if (!orderType) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await medicalStaffService.createOrder(appointmentId, {
        orderType,
        description,
        sendDirectlyToAuthorization,
        items,
      });
      setWorkspace((prev) => (prev ? { ...prev, orders: [created, ...prev.orders] } : prev));
      setShowOrderModal(false);
      setOrderType('');
      setDescription(t('orderMessageTemplate'));
      setItems([]);
      setDraftItem(EMPTY_ITEM);
      setSuccess(t('orderCreatedSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmUploadDoc = async () => {
    if (!docType || !docFile) return;
    setSubmitting(true);
    setError(null);
    try {
      const uploaded = await medicalStaffService.uploadAppointmentDocument(
        appointmentId,
        docType,
        docFile,
        docNotes
      );
      setWorkspace((prev) =>
        prev ? { ...prev, documents: [uploaded, ...prev.documents] } : prev
      );
      setShowUploadModal(false);
      setDocType('');
      setDocFile(null);
      setDocNotes('');
      if (docInputRef.current) docInputRef.current.value = '';
      setSuccess(t('documentUploadedSuccess'));
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishAppointment = async () => {
    setSubmitting(true);
    setError(null);
    try {
      if (dirty && !isFinalized) {
        await medicalStaffService.saveEncounterDraft(appointmentId, encounterForm);
      }
      await medicalStaffService.finishAppointment(appointmentId);
      navigate('/medical-staff/day-appointments', { replace: true });
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveClinicalProfile = async (payload: UpdateClinicalProfilePayload) => {
    if (!workspace?.appointment.patient) return;
    const updated = await medicalStaffService.updateClinicalProfile(
      workspace.appointment.patient.id,
      payload
    );
    setPatientHistory((prev) => (prev ? { ...prev, patient: updated } : prev));
    setSuccess(t('clinicalProfileUpdated'));
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (!workspace || !workspace.appointment.patient) {
    return (
      <div className="container mt-5">
        <StatusAlert variant="danger" message={error ?? t('auth.somethingWentWrong')} />
        <Link to="/medical-staff/day-appointments" className="btn btn-secondary">
          {t('back')}
        </Link>
      </div>
    );
  }

  const { appointment, orders, documents } = workspace;
  const patient = patientHistory?.patient ?? appointment.patient!;
  const specialty = appointment.specialty ?? appointment.doctor.medicalSpecialty ?? 'GENERAL';

  return (
    <div className="container mt-4 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <div>
          <h1 className="mb-1">{t('appointmentAtention')}</h1>
          <div className="text-muted">
            {translateDynamic(`appointment.type.${specialty}`, specialty)} &bull;{' '}
            {formatDate(appointment.date, language)} {formatTime(appointment.time)}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/medical-staff/day-appointments" className="btn btn-secondary">
            {t('back')}
          </Link>
          {patientHistory && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => setShowClinicalModal(true)}
            >
              {t('editClinicalData')}
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowFinishModal(true)}
          >
            {t('finishAppointment')}
          </button>
        </div>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ClinicalAlertBanner patient={patient} />

      <ul className="nav nav-pills mb-3" role="tablist">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'soap' ? 'active' : ''}`}
            onClick={() => setActiveTab('soap')}
          >
            {t('tabVitalsSoap')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            {t('tabOrdersRx')} ({orders.length})
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'history' ? 'active' : ''}`}
            onClick={() => setActiveTab('history')}
          >
            {t('tabPatientHistory')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'documents' ? 'active' : ''}`}
            onClick={() => setActiveTab('documents')}
          >
            {t('tabDocuments')} ({documents.length})
          </button>
        </li>
      </ul>

      <hr />

      {/* TAB 1: Vitals + SOAP + CIE-10 */}
      {activeTab === 'soap' && (
        <div className="card mb-4">
          <div className="card-body">
            <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
              <h2 className="mb-0">{t('vitalSigns')}</h2>
              <div className="d-flex align-items-center gap-2">
                {lastSavedAt && (
                  <span className="small text-muted">
                    {t('autoSavedAt')} {lastSavedAt}
                  </span>
                )}
                {isFinalized ? (
                  <span className="badge ms-pill-primary">{t('encounterSealedBadge')}</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={savingDraft}
                    onClick={() => void saveDraftInternal(false)}
                  >
                    {t('saveDraft')}
                  </button>
                )}
              </div>
            </div>

            {highBpAlert && (
              <div className="alert alert-danger py-2">{t('bpAlertHigh')}</div>
            )}

            <div className="row g-2 mb-4">
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('systolicBp')}</label>
                <input
                  type="number"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.systolicBp ?? ''}
                  onChange={(e) =>
                    updateField('systolicBp', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('diastolicBp')}</label>
                <input
                  type="number"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.diastolicBp ?? ''}
                  onChange={(e) =>
                    updateField('diastolicBp', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('heartRate')}</label>
                <input
                  type="number"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.heartRate ?? ''}
                  onChange={(e) =>
                    updateField('heartRate', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('respiratoryRate')}</label>
                <input
                  type="number"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.respiratoryRate ?? ''}
                  onChange={(e) =>
                    updateField('respiratoryRate', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('temperature')}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.temperature ?? ''}
                  onChange={(e) =>
                    updateField('temperature', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-3">
                <label className="form-label small">{t('oxygenSaturation')}</label>
                <input
                  type="number"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.oxygenSaturation ?? ''}
                  onChange={(e) =>
                    updateField(
                      'oxygenSaturation',
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small">{t('weightKg')}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.weightKg ?? ''}
                  onChange={(e) =>
                    updateField('weightKg', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-6 col-md-2">
                <label className="form-label small">{t('heightCm')}</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-control"
                  disabled={isFinalized}
                  value={encounterForm.heightCm ?? ''}
                  onChange={(e) =>
                    updateField('heightCm', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
              <div className="col-12 col-md-2">
                <label className="form-label small">{t('bmiLabel')}</label>
                <div className="form-control bg-light fw-bold">
                  {liveBmi !== null ? liveBmi : '-'}
                </div>
              </div>
            </div>

            <hr />
            <h2 className="mb-3">{t('soapSection')}</h2>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">{t('chiefComplaint')}</label>
                <textarea
                  className="form-control"
                  rows={2}
                  disabled={isFinalized}
                  value={encounterForm.chiefComplaint}
                  onChange={(e) => updateField('chiefComplaint', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">{t('currentIllness')}</label>
                <textarea
                  className="form-control"
                  rows={2}
                  disabled={isFinalized}
                  value={encounterForm.currentIllness}
                  onChange={(e) => updateField('currentIllness', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">{t('physicalExam')}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  disabled={isFinalized}
                  value={encounterForm.physicalExam}
                  onChange={(e) => updateField('physicalExam', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">{t('assessmentLabel')}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  disabled={isFinalized}
                  value={encounterForm.assessment}
                  onChange={(e) => updateField('assessment', e.target.value)}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">{t('primaryDiagnosisIcd10')}</label>
                <input
                  type="text"
                  className="form-control mb-2"
                  disabled={isFinalized}
                  placeholder={t('searchIcd10Placeholder')}
                  value={icdQuery}
                  onChange={(e) => setIcdQuery(e.target.value)}
                />
                {icdResults.length > 0 && !isFinalized && (
                  <div className="list-group mb-2" style={{ maxHeight: 180, overflowY: 'auto' }}>
                    {icdResults.map((entry) => (
                      <button
                        type="button"
                        key={entry.code}
                        className="list-group-item list-group-item-action py-1 small"
                        onClick={() => {
                          updateField('primaryDiagnosisCode', entry.code);
                          updateField('primaryDiagnosisName', entry.name);
                          setIcdQuery('');
                          setIcdResults([]);
                        }}
                      >
                        <strong>{entry.code}</strong> — {entry.name}{' '}
                        <span className="text-muted">({entry.category})</span>
                      </button>
                    ))}
                  </div>
                )}
                {encounterForm.primaryDiagnosisCode && (
                  <div className="alert alert-light border py-2 mb-0 d-flex justify-content-between align-items-center">
                    <span>
                      <span className="badge ms-pill-neutral me-2">
                        {encounterForm.primaryDiagnosisCode}
                      </span>
                      {encounterForm.primaryDiagnosisName}
                    </span>
                    {!isFinalized && (
                      <button
                        type="button"
                        className="btn-close btn-sm"
                        aria-label="Clear"
                        onClick={() => {
                          updateField('primaryDiagnosisCode', '');
                          updateField('primaryDiagnosisName', '');
                        }}
                      />
                    )}
                  </div>
                )}
              </div>

              <div className="col-md-6">
                <label className="form-label">{t('secondaryDiagnoses')}</label>
                <textarea
                  className="form-control"
                  rows={2}
                  disabled={isFinalized}
                  value={encounterForm.secondaryDiagnoses}
                  onChange={(e) => updateField('secondaryDiagnoses', e.target.value)}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">{t('treatmentPlan')}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  disabled={isFinalized}
                  value={encounterForm.treatmentPlan}
                  onChange={(e) => updateField('treatmentPlan', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">{t('patientRecommendations')}</label>
                <textarea
                  className="form-control"
                  rows={3}
                  disabled={isFinalized}
                  value={encounterForm.patientRecommendations}
                  onChange={(e) => updateField('patientRecommendations', e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Orders & Structured Prescriptions */}
      {activeTab === 'orders' && (
        <div className="row g-4">
          <div className="col-lg-7">
            <div className="card">
              <div className="card-body">
                <h2>{t('realizeOrder')}</h2>

                {allergyCollision && (
                  <div className="alert alert-danger">
                    <strong>{t('allergyWarningTitle')}</strong>
                    <div className="small">
                      {t('allergyWarningText')} <strong>{allergyCollision}</strong>
                    </div>
                  </div>
                )}

                <div className="mb-3">
                  <label htmlFor="orderType" className="form-label">
                    {t('orderType')}
                  </label>
                  <select
                    id="orderType"
                    className="form-select"
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as OrderType)}
                  >
                    <option value="" disabled>
                      {t('selectTypeOfOrder')}
                    </option>
                    <option value="MEDICATION">{t('order.type.MEDICATION')}</option>
                    <option value="LAB_APPOINTMENT">{t('order.type.LAB_APPOINTMENT')}</option>
                    <option value="SPECIALIST_APPOINTMENT">
                      {t('order.type.SPECIALIST_APPOINTMENT')}
                    </option>
                  </select>
                </div>

                {/* Structured Items Builder */}
                <div className="border rounded p-3 bg-white mb-3">
                  <h6 className="fw-bold mb-2">{t('structuredItems')}</h6>
                  {orderType !== 'MEDICATION' && (
                    <div className="mb-2">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder={t('searchCupsPlaceholder')}
                        value={cupsQuery}
                        onChange={(e) => setCupsQuery(e.target.value)}
                      />
                      {cupsResults.length > 0 && (
                        <div
                          className="list-group mt-1"
                          style={{ maxHeight: 150, overflowY: 'auto' }}
                        >
                          {cupsResults.map((entry) => (
                            <button
                              type="button"
                              key={entry.code}
                              className="list-group-item list-group-item-action py-1 small"
                              onClick={() => {
                                setDraftItem((prev) => ({
                                  ...prev,
                                  code: entry.code,
                                  itemName: entry.name,
                                }));
                                setCupsQuery('');
                                setCupsResults([]);
                              }}
                            >
                              <strong>{entry.code}</strong> — {entry.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="row g-2 mb-2">
                    <div className="col-md-8">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder={t('itemNameLabel')}
                        value={draftItem.itemName}
                        onChange={(e) =>
                          setDraftItem((p) => ({ ...p, itemName: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder={t('codeLabel')}
                        value={draftItem.code ?? ''}
                        onChange={(e) => setDraftItem((p) => ({ ...p, code: e.target.value }))}
                      />
                    </div>
                    {orderType === 'MEDICATION' && (
                      <>
                        <div className="col-6 col-md-3">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={t('dosageLabel')}
                            value={draftItem.dosage ?? ''}
                            onChange={(e) =>
                              setDraftItem((p) => ({ ...p, dosage: e.target.value }))
                            }
                          />
                        </div>
                        <div className="col-6 col-md-3">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={t('routeLabel')}
                            value={draftItem.route ?? ''}
                            onChange={(e) =>
                              setDraftItem((p) => ({ ...p, route: e.target.value }))
                            }
                          />
                        </div>
                        <div className="col-6 col-md-3">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={t('frequencyLabel')}
                            value={draftItem.frequency ?? ''}
                            onChange={(e) =>
                              setDraftItem((p) => ({ ...p, frequency: e.target.value }))
                            }
                          />
                        </div>
                        <div className="col-6 col-md-3">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder={t('durationLabel')}
                            value={draftItem.duration ?? ''}
                            onChange={(e) =>
                              setDraftItem((p) => ({ ...p, duration: e.target.value }))
                            }
                          />
                        </div>
                      </>
                    )}
                    <div className="col-4 col-md-3">
                      <input
                        type="number"
                        min={1}
                        className="form-control form-control-sm"
                        placeholder={t('quantityLabel')}
                        value={draftItem.quantity ?? ''}
                        onChange={(e) =>
                          setDraftItem((p) => ({
                            ...p,
                            quantity: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                      />
                    </div>
                    <div className="col-8 col-md-6">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder={t('instructionsLabel')}
                        value={draftItem.instructions ?? ''}
                        onChange={(e) =>
                          setDraftItem((p) => ({ ...p, instructions: e.target.value }))
                        }
                      />
                    </div>
                    <div className="col-12 col-md-3 d-grid">
                      <button
                        type="button"
                        className="btn btn-outline-primary btn-sm"
                        disabled={!draftItem.itemName.trim()}
                        onClick={handleAddStructuredItem}
                      >
                        {t('addItem')}
                      </button>
                    </div>
                  </div>

                  {items.length > 0 && (
                    <ul className="list-group list-group-flush small">
                      {items.map((it, idx) => (
                        <li
                          key={idx}
                          className="list-group-item d-flex justify-content-between align-items-center px-0"
                        >
                          <span>
                            <strong>{it.itemName}</strong>
                            {it.code ? ` (${it.code})` : ''}
                            {it.dosage ? ` — ${it.dosage}` : ''}
                            {it.frequency ? `, ${it.frequency}` : ''}
                          </span>
                          <button
                            type="button"
                            className="btn btn-link btn-sm text-danger p-0"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            {t('removeItem')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mb-3">
                  <label htmlFor="description" className="form-label">
                    {t('description')}
                  </label>
                  <textarea
                    id="description"
                    className="form-control"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>
                <div className="form-check mb-3">
                  <input
                    id="sendDirectly"
                    type="checkbox"
                    className="form-check-input"
                    checked={sendDirectlyToAuthorization}
                    onChange={(e) => setSendDirectlyToAuthorization(e.target.checked)}
                  />
                  <label htmlFor="sendDirectly" className="form-check-label">
                    {t('sendDirectlyToAuthorization')}
                  </label>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!orderType || (!description.trim() && items.length === 0)}
                  onClick={() => setShowOrderModal(true)}
                >
                  {t('doOrder')}
                </button>
              </div>
            </div>
          </div>

          <div className="col-lg-5">
            <h3>{t('ordersCreatedInVisit')}</h3>
            {orders.length === 0 ? (
              <div className="alert alert-light border">{t('noOrdersCompleted')}</div>
            ) : (
              orders.map((order) => <OrderCard key={order.id} order={order} showStatus />)
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Patient History in Context */}
      {activeTab === 'history' && patientHistory && (
        <PatientHistorySection
          finishedAppointments={patientHistory.finishedAppointments}
          completedOrders={patientHistory.completedOrders}
          documents={patientHistory.documents.content}
          encounters={patientHistory.encounters}
          appointmentsHeading={t('lastAppointments')}
          ordersHeading={t('lastOrders')}
          resultsHeading={t('lastResults')}
        />
      )}

      {/* TAB 4: Documents linked to Appointment */}
      {activeTab === 'documents' && (
        <div className="row g-4">
          <div className="col-md-5">
            <div className="card">
              <div className="card-body">
                <h2>{t('uploadDocument')}</h2>
                <div className="mb-3">
                  <label className="form-label">{t('documentType')}</label>
                  <select
                    className="form-select"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocumentType)}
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
                  <label className="form-label">{t('file')}</label>
                  <input
                    ref={docInputRef}
                    type="file"
                    className="form-control"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setDocFile(e.target.files?.[0] ?? null)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">{t('clinicalNotesOptional')}</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={docNotes}
                    onChange={(e) => setDocNotes(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!docType || !docFile}
                  onClick={() => setShowUploadModal(true)}
                >
                  {t('uploadDocumentButton')}
                </button>
              </div>
            </div>
          </div>
          <div className="col-md-7">
            <div className="row">
              {documents.map((doc) => (
                <div className="col-md-6 mb-3" key={doc.id}>
                  <DocumentCard document={doc} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <ConfirmModal
        show={showOrderModal}
        title={t('confirmOrder')}
        submitting={submitting}
        onCancel={() => setShowOrderModal(false)}
        onConfirm={() => void handleConfirmOrder()}
      >
        <p>
          <strong>{t('orderType')}</strong>{' '}
          {orderType ? translateDynamic(`order.type.${orderType}`, orderType) : ''}
        </p>
        {items.length > 0 && (
          <p>
            <strong>{t('structuredItems')}:</strong> {items.map((i) => i.itemName).join(', ')}
          </p>
        )}
        <p>
          <strong>{t('description')}</strong> {description}
        </p>
        <p className="mb-0">{t('areYouSureOrder')}</p>
      </ConfirmModal>

      <ConfirmModal
        show={showUploadModal}
        title={t('confirmDocument')}
        submitting={submitting}
        onCancel={() => setShowUploadModal(false)}
        onConfirm={() => void handleConfirmUploadDoc()}
      >
        <p>
          <strong>{t('documentType')}</strong>{' '}
          {docType ? t(`document.type.${docType}`) : ''}
        </p>
        <p>
          <strong>{t('file')}</strong> {docFile?.name}
        </p>
        <p className="mb-0">{t('areYouSureDocument')}</p>
      </ConfirmModal>

      <ConfirmModal
        show={showFinishModal}
        title={t('confirmFinish')}
        submitting={submitting}
        onCancel={() => setShowFinishModal(false)}
        onConfirm={() => void handleFinishAppointment()}
      >
        <p>{t('areYouSureFinish')}</p>
        <p>
          <strong>{t('patient')}</strong> {patient.firstName} {patient.lastName}
        </p>
        <p>
          <strong>{t('date')}</strong> {formatDate(appointment.date, language)}
        </p>
        <p className="mb-0">
          <strong>{t('time')}</strong> {formatTime(appointment.time)}
        </p>
      </ConfirmModal>

      {patientHistory && (
        <ClinicalProfileModal
          show={showClinicalModal}
          patient={patientHistory.patient}
          onClose={() => setShowClinicalModal(false)}
          onSave={handleSaveClinicalProfile}
        />
      )}
    </div>
  );
}
