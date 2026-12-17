import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { adminService } from '../../services/adminService';
import { extractErrorCode } from '../../services/apiClient';
import type { ClinicLocationDto, SpecialtyConfigDto } from '../../types/appointment';
import type { AppointmentPlace } from '../../types/common';

type Tab = 'locations' | 'specialties';

export function AdminCatalogsPage() {
  const { t, translateDynamic } = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>('locations');
  const [locations, setLocations] = useState<ClinicLocationDto[]>([]);
  const [specialties, setSpecialties] = useState<SpecialtyConfigDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Location modal
  const [editingLocation, setEditingLocation] = useState<ClinicLocationDto | 'new' | null>(null);
  const [locCode, setLocCode] = useState('');
  const [locName, setLocName] = useState('');
  const [locAddress, setLocAddress] = useState('');
  const [locCity, setLocCity] = useState('Neiva');
  const [locPhone, setLocPhone] = useState('');
  const [locPlaceType, setLocPlaceType] = useState<AppointmentPlace>('CLINIC_CENTER');
  const [locActive, setLocActive] = useState(true);

  // Specialty modal
  const [editingSpec, setEditingSpec] = useState<SpecialtyConfigDto | null>(null);
  const [specNameEs, setSpecNameEs] = useState('');
  const [specNameEn, setSpecNameEn] = useState('');
  const [specNamePt, setSpecNamePt] = useState('');
  const [specDuration, setSpecDuration] = useState(20);
  const [specRequiresOrder, setSpecRequiresOrder] = useState(false);
  const [specTelemedicine, setSpecTelemedicine] = useState(true);
  const [specPlace, setSpecPlace] = useState<AppointmentPlace>('CLINIC_CENTER');
  const [specActive, setSpecActive] = useState(true);

  const loadCatalogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [locs, specs] = await Promise.all([
        adminService.getAllLocations(),
        adminService.getAllSpecialties(),
      ]);
      setLocations(locs);
      setSpecialties(specs);
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setLoading(false);
    }
  }, [t, translateDynamic]);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  const openLocationModal = (loc: ClinicLocationDto | 'new') => {
    setEditingLocation(loc);
    if (loc === 'new') {
      setLocCode('');
      setLocName('');
      setLocAddress('');
      setLocCity('Neiva');
      setLocPhone('');
      setLocPlaceType('CLINIC_CENTER');
      setLocActive(true);
    } else {
      setLocCode(loc.code);
      setLocName(loc.name);
      setLocAddress(loc.address);
      setLocCity(loc.city);
      setLocPhone(loc.phone);
      setLocPlaceType(loc.placeType);
      setLocActive(loc.active);
    }
  };

  const handleSaveLocation = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingLocation) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = {
        code: locCode,
        name: locName,
        address: locAddress,
        city: locCity,
        phone: locPhone,
        placeType: locPlaceType,
        active: locActive,
      };
      if (editingLocation === 'new') {
        await adminService.createLocation(payload);
      } else {
        await adminService.updateLocation(editingLocation.id, payload);
      }
      setEditingLocation(null);
      setSuccess(t('locationSavedSuccess'));
      await loadCatalogs();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleLocationActive = async (loc: ClinicLocationDto) => {
    setError(null);
    try {
      await adminService.toggleLocationActive(loc.id, !loc.active);
      await loadCatalogs();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    }
  };

  const openSpecialtyModal = (spec: SpecialtyConfigDto) => {
    setEditingSpec(spec);
    setSpecNameEs(spec.nameEs);
    setSpecNameEn(spec.nameEn);
    setSpecNamePt(spec.namePt);
    setSpecDuration(spec.slotDurationMinutes);
    setSpecRequiresOrder(spec.requiresOrder);
    setSpecTelemedicine(spec.telemedicineAllowed);
    setSpecPlace(spec.defaultPlace);
    setSpecActive(spec.active);
  };

  const handleSaveSpecialty = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSpec) return;
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await adminService.updateSpecialty(editingSpec.id, {
        nameEs: specNameEs,
        nameEn: specNameEn,
        namePt: specNamePt,
        slotDurationMinutes: specDuration,
        requiresOrder: specRequiresOrder,
        telemedicineAllowed: specTelemedicine,
        defaultPlace: specPlace,
        active: specActive,
      });
      setEditingSpec(null);
      setSuccess(t('specialtySavedSuccess'));
      await loadCatalogs();
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && locations.length === 0) {
    return <LoadingSpinner />;
  }

  return (
    <div className="container mt-5 mb-5">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="mb-0">{t('adminCatalogsTitle')}</h1>
        {activeTab === 'locations' && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openLocationModal('new')}
          >
            {t('addLocationButton')}
          </button>
        )}
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert variant="success" message={success} onClose={() => setSuccess(null)} />

      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'locations' ? 'active' : ''}`}
            onClick={() => setActiveTab('locations')}
          >
            {t('locationsTab')}
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'specialties' ? 'active' : ''}`}
            onClick={() => setActiveTab('specialties')}
          >
            {t('specialtiesTab')}
          </button>
        </li>
      </ul>

      {activeTab === 'locations' && (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>{t('locationCodeLabel')}</th>
                <th>{t('locationNameLabel')}</th>
                <th>{t('address')}</th>
                <th>{t('city')}</th>
                <th>{t('phone')}</th>
                <th>{t('activeStatusLabel')}</th>
                <th>{t('action')}</th>
              </tr>
            </thead>
            <tbody>
              {locations.map((loc) => (
                <tr key={loc.id}>
                  <td><code>{loc.code}</code></td>
                  <td>{loc.name}</td>
                  <td>{loc.address}</td>
                  <td>{loc.city}</td>
                  <td>{loc.phone}</td>
                  <td>
                    <span className={`badge ${loc.active ? 'text-bg-success' : 'text-bg-danger'}`}>
                      {loc.active ? t('activeBadge') : t('inactiveBadge')}
                    </span>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => openLocationModal(loc)}
                      >
                        {t('edit')}
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${loc.active ? 'btn-outline-danger' : 'btn-outline-success'}`}
                        onClick={() => void handleToggleLocationActive(loc)}
                      >
                        {loc.active ? t('deactivateButton') : t('activateButton')}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'specialties' && (
        <div className="row g-3">
          {specialties.map((spec) => (
            <div className="col-md-6" key={spec.id}>
              <div className="card h-100">
                <div className="card-body">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div>
                      <h5 className="mb-0">{spec.nameEs}</h5>
                      <small className="text-muted">
                        EN: {spec.nameEn} · PT: {spec.namePt}
                      </small>
                    </div>
                    <span className={`badge ${spec.active ? 'text-bg-success' : 'text-bg-danger'}`}>
                      {spec.active ? t('activeBadge') : t('inactiveBadge')}
                    </span>
                  </div>
                  <p className="mb-2 small">
                    <strong>{t('slotDurationLabel')}:</strong> {spec.slotDurationMinutes} min ·{' '}
                    <strong>{t('requiresOrderBadge')}:</strong> {spec.requiresOrder ? 'Sí' : 'No'} ·{' '}
                    <strong>{t('modalityTelemedicine')}:</strong> {spec.telemedicineAllowed ? 'Sí' : 'No'}
                  </p>
                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => openSpecialtyModal(spec)}
                  >
                    {t('edit')}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingLocation && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => !submitting && setEditingLocation(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingLocation === 'new' ? t('addLocationButton') : t('editLocationTitle')}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setEditingLocation(null)}
                />
              </div>
              <form onSubmit={handleSaveLocation}>
                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label">{t('locationCodeLabel')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={locCode}
                      onChange={(e) => setLocCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('locationNameLabel')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={locName}
                      onChange={(e) => setLocName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('address')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={locAddress}
                      onChange={(e) => setLocAddress(e.target.value)}
                      required
                    />
                  </div>
                  <div className="row g-2 mb-2">
                    <div className="col-6">
                      <label className="form-label">{t('city')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={locCity}
                        onChange={(e) => setLocCity(e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-6">
                      <label className="form-label">{t('phone')}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={locPhone}
                        onChange={(e) => setLocPhone(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('placeTypeLabel')}</label>
                    <select
                      className="form-select"
                      value={locPlaceType}
                      onChange={(e) => setLocPlaceType(e.target.value as AppointmentPlace)}
                    >
                      <option value="CLINIC_CENTER">{t('appointment.place.CLINIC_CENTER')}</option>
                      <option value="DENTAL_CENTER">{t('appointment.place.DENTAL_CENTER')}</option>
                      <option value="DIAGNOSTIC_CENTER">
                        {t('appointment.place.DIAGNOSTIC_CENTER')}
                      </option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={submitting}
                    onClick={() => setEditingLocation(null)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? t('loading') : t('saveChanges')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {editingSpec && (
        <div
          className="modal fade show d-block"
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
          onClick={() => !submitting && setEditingSpec(null)}
        >
          <div className="modal-dialog modal-dialog-centered" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">{t('editSpecialtyTitle')} ({editingSpec.code})</h5>
                <button
                  type="button"
                  className="btn-close"
                  aria-label="Close"
                  onClick={() => setEditingSpec(null)}
                />
              </div>
              <form onSubmit={handleSaveSpecialty}>
                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label">Nombre (ES)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={specNameEs}
                      onChange={(e) => setSpecNameEs(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Name (EN)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={specNameEn}
                      onChange={(e) => setSpecNameEn(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Nome (PT)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={specNamePt}
                      onChange={(e) => setSpecNamePt(e.target.value)}
                      required
                    />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">{t('slotDurationLabel')}</label>
                    <input
                      type="number"
                      min={10}
                      max={120}
                      className="form-control"
                      value={specDuration}
                      onChange={(e) => setSpecDuration(Number(e.target.value))}
                      required
                    />
                  </div>
                  <div className="form-check mb-2">
                    <input
                      id="specReqOrder"
                      type="checkbox"
                      className="form-check-input"
                      checked={specRequiresOrder}
                      onChange={(e) => setSpecRequiresOrder(e.target.checked)}
                    />
                    <label htmlFor="specReqOrder" className="form-check-label">
                      {t('requiresOrderBadge')}
                    </label>
                  </div>
                  <div className="form-check">
                    <input
                      id="specTele"
                      type="checkbox"
                      className="form-check-input"
                      checked={specTelemedicine}
                      onChange={(e) => setSpecTelemedicine(e.target.checked)}
                    />
                    <label htmlFor="specTele" className="form-check-label">
                      {t('telemedicineSupportedBadge')}
                    </label>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={submitting}
                    onClick={() => setEditingSpec(null)}
                  >
                    {t('cancel')}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? t('loading') : t('saveChanges')}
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
