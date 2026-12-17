import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { StatusAlert } from '../../components/common/StatusAlert';
import { useLanguage } from '../../context/LanguageContext';
import { extractErrorCode } from '../../services/apiClient';
import { catalogService } from '../../services/catalogService';
import { patientService } from '../../services/patientService';
import type {
  AppointmentDto,
  ClinicLocationDto,
  SpecialtyConfigDto,
} from '../../types/appointment';
import type { AppointmentModality, MedicalSpecialty, PreferredTimeOfDay } from '../../types/common';
import type { OrderDto } from '../../types/order';
import { formatDate, formatDateTime, formatTime } from '../../utils/formatters';
import { downloadAppointmentIcs } from '../../utils/icsExport';

type WizardStep = 'select-type' | 'select-order' | 'select-appointment' | 'confirmed';
type TimeFilter = 'ALL' | 'MORNING' | 'AFTERNOON';

export function ScheduleAppointmentPage() {
  const { language, t, translateDynamic } = useLanguage();

  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [specialties, setSpecialties] = useState<SpecialtyConfigDto[]>([]);
  const [locations, setLocations] = useState<ClinicLocationDto[]>([]);

  const [step, setStep] = useState<WizardStep>('select-type');
  const [selectedSpecialty, setSelectedSpecialty] = useState<MedicalSpecialty | ''>('');
  const [modality, setModality] = useState<AppointmentModality>('IN_PERSON');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');

  const [authorizedOrders, setAuthorizedOrders] = useState<OrderDto[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');

  const [availableAppointments, setAvailableAppointments] = useState<AppointmentDto[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('ALL');
  const [bookedAppointment, setBookedAppointment] = useState<AppointmentDto | null>(null);

  const [waitlistTimePref, setWaitlistTimePref] = useState<PreferredTimeOfDay>('ANY');
  const [waitlistNotes, setWaitlistNotes] = useState('');
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);
  const [waitlistSuccess, setWaitlistSuccess] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      try {
        const [specs, locs] = await Promise.all([
          catalogService.getSpecialties(),
          catalogService.getLocations(),
        ]);
        if (!active) return;
        setSpecialties(specs);
        setLocations(locs);
        if (specs.length > 0) {
          setSelectedSpecialty(specs[0].code);
        }
      } catch (err) {
        if (active) setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
      } finally {
        if (active) setLoadingCatalog(false);
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, [t, translateDynamic]);

  const currentSpec = useMemo(
    () => specialties.find((s) => s.code === selectedSpecialty) ?? null,
    [specialties, selectedSpecialty]
  );

  const matchingLocations = useMemo(() => {
    if (!currentSpec) return locations;
    return locations.filter((l) => l.placeType === currentSpec.defaultPlace);
  }, [locations, currentSpec]);

  const getSpecialtyName = (spec: SpecialtyConfigDto): string => {
    if (language === 'en') return spec.nameEn;
    if (language === 'pt') return spec.namePt;
    return spec.nameEs;
  };

  const handleSelectSpecialty = (spec: SpecialtyConfigDto) => {
    setSelectedSpecialty(spec.code);
    if (!spec.telemedicineAllowed && modality === 'TELEMEDICINE') {
      setModality('IN_PERSON');
    }
    setSelectedLocationId('');
  };

  const handleStepOneSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedSpecialty) return;
    setError(null);
    setWaitlistSuccess(null);
    setSubmitting(true);
    try {
      const response = await patientService.getAvailableAppointments(
        selectedSpecialty,
        modality === 'IN_PERSON' && selectedLocationId ? Number(selectedLocationId) : null
      );
      setAuthorizedOrders(response.authorizedOrders);
      setAvailableAppointments(response.appointments);
      setSelectedOrderId(
        response.authorizedOrders.length > 0 ? String(response.authorizedOrders[0].id) : ''
      );
      const dates = Array.from(new Set(response.appointments.map((a) => a.date)));
      setSelectedDate(dates[0] ?? '');
      setTimeFilter('ALL');
      setStep(response.requiresOrder ? 'select-order' : 'select-appointment');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookSlot = async (appointmentId: number) => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await patientService.scheduleAppointment(
        appointmentId,
        selectedOrderId ? Number(selectedOrderId) : null,
        modality,
        modality === 'IN_PERSON' && selectedLocationId ? Number(selectedLocationId) : null
      );
      setBookedAppointment(created);
      setStep('confirmed');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinWaitlist = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedSpecialty) return;
    setError(null);
    setWaitlistSuccess(null);
    setJoiningWaitlist(true);
    try {
      await patientService.joinWaitlist({
        specialty: selectedSpecialty,
        preferredModality: modality,
        preferredTimeOfDay: waitlistTimePref,
        notes: waitlistNotes,
      });
      setWaitlistSuccess(t('waitlistJoinedSuccess'));
      setWaitlistNotes('');
    } catch (err) {
      setError(translateDynamic(extractErrorCode(err), t('auth.somethingWentWrong')));
    } finally {
      setJoiningWaitlist(false);
    }
  };

  const uniqueDates = useMemo(() => {
    const counts = new Map<string, number>();
    for (const appt of availableAppointments) {
      counts.set(appt.date, (counts.get(appt.date) ?? 0) + 1);
    }
    return Array.from(counts.entries());
  }, [availableAppointments]);

  const doctorGroups = useMemo(() => {
    const filtered = availableAppointments.filter((a) => {
      if (selectedDate && a.date !== selectedDate) return false;
      const hour = Number(a.time.split(':')[0] || 0);
      if (timeFilter === 'MORNING') return hour < 12;
      if (timeFilter === 'AFTERNOON') return hour >= 12;
      return true;
    });

    const byDoctor = new Map<number, { doctor: AppointmentDto['doctor']; slots: AppointmentDto[] }>();
    for (const slot of filtered) {
      const existing = byDoctor.get(slot.doctor.id);
      if (existing) {
        existing.slots.push(slot);
      } else {
        byDoctor.set(slot.doctor.id, { doctor: slot.doctor, slots: [slot] });
      }
    }
    return Array.from(byDoctor.values());
  }, [availableAppointments, selectedDate, timeFilter]);

  if (loadingCatalog) {
    return <LoadingSpinner />;
  }

  const stepIndex =
    step === 'select-type'
      ? 1
      : step === 'select-order'
        ? 2
        : step === 'select-appointment'
          ? 3
          : 4;

  return (
    <div className="container-fluid px-lg-3 mt-2 mb-5">
      {/* Modern Progress Stepper */}
      <div className="ms-stepper-card mb-4 ms-animate-fade-up">
        <div className="d-flex flex-wrap justify-content-between gap-2 mb-2 small fw-semibold">
          <span className={stepIndex >= 1 ? 'text-success' : 'text-muted'}>
            <i className="bi bi-1-circle-fill me-1" />
            {t('stepSpecialtyModality')}
          </span>
          {(currentSpec?.requiresOrder || authorizedOrders.length > 0) && (
            <span className={stepIndex >= 2 ? 'text-success' : 'text-muted'}>
              <i className="bi bi-2-circle-fill me-1" />
              {t('stepAuthorizedOrder')}
            </span>
          )}
          <span className={stepIndex >= 3 ? 'text-success' : 'text-muted'}>
            <i className="bi bi-3-circle-fill me-1" />
            {t('stepDateDoctorTime')}
          </span>
          <span className={stepIndex >= 4 ? 'text-success' : 'text-muted'}>
            <i className="bi bi-4-circle-fill me-1" />
            {t('stepConfirmation')}
          </span>
        </div>
        <div className="progress rounded-pill" style={{ height: 9, backgroundColor: '#e5f2ef' }}>
          <div
            className="progress-bar rounded-pill"
            role="progressbar"
            style={{
              width: `${stepIndex * 25}%`,
              background: 'var(--ms-gradient-brand)',
              transition: 'width 0.35s ease',
            }}
          />
        </div>
      </div>

      <StatusAlert variant="danger" message={error} onClose={() => setError(null)} />
      <StatusAlert
        variant="success"
        message={waitlistSuccess}
        onClose={() => setWaitlistSuccess(null)}
      />

      {step === 'select-type' && (
        <div className="row align-items-start g-4 ms-animate-fade-up">
          <div className="col-lg-4">
            <div className="card text-center p-4">
              <img
                src="/img/schedule-appointment-process-preview.png"
                alt="Schedule Appointment"
                className="img-fluid mx-auto mb-3"
                style={{ maxWidth: 280 }}
              />
              <h5 className="fw-bold mb-1">{t('selectTypeOfAppointment')}</h5>
              <p className="small text-muted mb-0">{t('selectTimeSlotHint')}</p>
            </div>
          </div>

          <div className="col-lg-8">
            <form onSubmit={handleStepOneSubmit}>
              <div className="row g-3 mb-4">
                {specialties.map((spec) => {
                  const selected = selectedSpecialty === spec.code;
                  return (
                    <div className="col-md-6" key={spec.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSpecialty(spec)}
                        className={`ms-spec-card ${selected ? 'is-selected' : ''}`}
                      >
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <h5 className="mb-1 fw-bold">{getSpecialtyName(spec)}</h5>
                          <span className="badge ms-pill-neutral">
                            <i className="bi bi-clock me-1 text-success" />
                            {spec.slotDurationMinutes} {t('slotDurationMinutes')}
                          </span>
                        </div>
                        <div className="d-flex flex-wrap gap-1 mt-2">
                          {spec.requiresOrder && (
                            <span className="badge ms-pill-aqua-soft">{t('requiresOrderBadge')}</span>
                          )}
                          {spec.telemedicineAllowed && (
                            <span className="badge ms-pill-aqua-soft">
                              <i className="bi bi-camera-video me-1" />
                              {t('telemedicineSupportedBadge')}
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="card mb-4">
                <div className="card-body">
                  <div className="mb-3">
                    <label className="form-label fw-bold">{t('selectModality')}</label>
                    <div className="d-flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={`btn ${
                          modality === 'IN_PERSON' ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setModality('IN_PERSON')}
                      >
                        <i className="bi bi-hospital me-2" />
                        {t('modalityInPerson')}
                      </button>
                      <button
                        type="button"
                        className={`btn ${
                          modality === 'TELEMEDICINE' ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        disabled={!currentSpec?.telemedicineAllowed}
                        onClick={() => setModality('TELEMEDICINE')}
                      >
                        <i className="bi bi-camera-video me-2" />
                        {t('modalityTelemedicine')}
                        {!currentSpec?.telemedicineAllowed && (
                          <span className="ms-1 small">
                            ({t('telemedicineNotAvailableSpecialty')})
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {modality === 'IN_PERSON' && (
                    <div>
                      <label className="form-label fw-bold">{t('selectClinicLocation')}</label>
                      <select
                        className="form-select"
                        value={selectedLocationId}
                        onChange={(e) => setSelectedLocationId(e.target.value)}
                      >
                        <option value="">{t('allLocations')}</option>
                        {matchingLocations.map((loc) => (
                          <option key={loc.id} value={loc.id}>
                            {loc.name} — {loc.address}, {loc.city}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <div className="action-buttons d-flex gap-2">
                <Link to="/patient/appointments" className="btn btn-secondary">
                  {t('back')}
                </Link>
                <button
                  type="submit"
                  className="btn btn-primary px-4"
                  disabled={submitting || !selectedSpecialty}
                >
                  {submitting ? t('loading') : t('continue')}
                  <i className="bi bi-arrow-right ms-2" />
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {step === 'select-order' && (
        <div className="card ms-animate-fade-up">
          <div className="card-body p-4">
            <h2 className="mb-3">{t('selectAuthorizedOrder')}</h2>
            <div className="row g-3 mb-4">
              {authorizedOrders.map((order) => {
                const isSelected = selectedOrderId === String(order.id);
                return (
                  <div className="col-md-6" key={order.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(String(order.id))}
                      className={`ms-spec-card ${isSelected ? 'is-selected' : ''}`}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <strong>
                          #{order.id} —{' '}
                          {translateDynamic(`order.type.${order.orderType}`, order.orderType)}
                        </strong>
                        <span className="badge ms-pill-primary">
                          {translateDynamic(`order.status.${order.status}`, order.status)}
                        </span>
                      </div>
                      <small className="text-muted d-block mb-2">
                        {formatDateTime(order.createdAt, language)}
                        {order.expiresAt &&
                          ` | ${t('expiresOn')}${formatDateTime(order.expiresAt, language)}`}
                      </small>
                      <p className="mb-0 small">{order.description}</p>
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep('select-type')}
              >
                {t('back')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedOrderId}
                onClick={() => setStep('select-appointment')}
              >
                {t('continue')}
                <i className="bi bi-arrow-right ms-2" />
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'select-appointment' && (
        <div className="ms-animate-fade-up">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="mb-0">{t('selectAvailableAppointment')}</h2>
              <small className="text-muted">
                {currentSpec ? getSpecialtyName(currentSpec) : selectedSpecialty} —{' '}
                {modality === 'TELEMEDICINE' ? t('modalityTelemedicine') : t('modalityInPerson')}
              </small>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() =>
                setStep(authorizedOrders.length > 0 ? 'select-order' : 'select-type')
              }
            >
              <i className="bi bi-arrow-left me-1" />
              {t('back')}
            </button>
          </div>

          {availableAppointments.length === 0 ? (
            <div className="card">
              <div className="card-body p-4">
                <div className="alert alert-info mb-3">{t('noAvailableAppointments')}</div>
                <h4>{t('joinWaitlistTitle')}</h4>
                <p className="text-muted">{t('joinWaitlistSubtitle')}</p>
                <form onSubmit={handleJoinWaitlist} className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">{t('preferredTimeLabel')}</label>
                    <select
                      className="form-select"
                      value={waitlistTimePref}
                      onChange={(e) => setWaitlistTimePref(e.target.value as PreferredTimeOfDay)}
                    >
                      <option value="ANY">{t('preferredTimeAny')}</option>
                      <option value="MORNING">{t('preferredTimeMorning')}</option>
                      <option value="AFTERNOON">{t('preferredTimeAfternoon')}</option>
                    </select>
                  </div>
                  <div className="col-md-8">
                    <label className="form-label">{t('reasonLabel')}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={waitlistNotes}
                      onChange={(e) => setWaitlistNotes(e.target.value)}
                      maxLength={400}
                    />
                  </div>
                  <div className="col-12">
                    <button type="submit" className="btn btn-primary" disabled={joiningWaitlist}>
                      {joiningWaitlist ? t('loading') : t('joinWaitlistButton')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <>
              {/* Date Chip Selector + Segmented Morning/Afternoon Filter */}
              <div className="card mb-4">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <span className="fw-bold d-flex align-items-center gap-2">
                      <i className="bi bi-calendar3 text-success" />
                      {t('availableDates')}
                    </span>
                    <div className="btn-group btn-group-sm" role="group">
                      <button
                        type="button"
                        className={`btn ${
                          timeFilter === 'ALL' ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setTimeFilter('ALL')}
                      >
                        {t('timeFilterAll')}
                      </button>
                      <button
                        type="button"
                        className={`btn ${
                          timeFilter === 'MORNING' ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setTimeFilter('MORNING')}
                      >
                        {t('timeFilterMorning')}
                      </button>
                      <button
                        type="button"
                        className={`btn ${
                          timeFilter === 'AFTERNOON' ? 'btn-primary' : 'btn-outline-secondary'
                        }`}
                        onClick={() => setTimeFilter('AFTERNOON')}
                      >
                        {t('timeFilterAfternoon')}
                      </button>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    {uniqueDates.map(([dateStr, count]) => (
                      <button
                        type="button"
                        key={dateStr}
                        className={`ms-date-chip ${selectedDate === dateStr ? 'is-active' : ''}`}
                        onClick={() => setSelectedDate(dateStr)}
                      >
                        <span>{formatDate(dateStr, language)}</span>
                        <span
                          className={`badge rounded-pill ${
                            selectedDate === dateStr
                              ? 'bg-white text-dark'
                              : 'ms-pill-neutral'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Doctor Cards Grid with Time Slot Pills (MediFlex / Mockup 3 inspired) */}
              {doctorGroups.length === 0 ? (
                <div className="alert alert-info">{t('noAvailableAppointments')}</div>
              ) : (
                <div className="row g-3">
                  {doctorGroups.map(({ doctor, slots }) => (
                    <div className="col-xl-6" key={doctor.id}>
                      <div className="ms-doctor-card">
                        <div className="ms-doctor-card-banner d-flex flex-wrap justify-content-between align-items-center gap-3">
                          <div className="d-flex align-items-center gap-3">
                            <img
                              src={
                                doctor.profilePicturePath ||
                                '/profile-pictures/profile-picture-default.png'
                              }
                              alt={doctor.firstName}
                              className="rounded-circle border border-3 border-white shadow-sm"
                              style={{ width: 58, height: 58, objectFit: 'cover' }}
                            />
                            <div>
                              <h5 className="mb-0 fw-bold">
                                Dr(a). {doctor.firstName} {doctor.lastName}
                              </h5>
                              <small className="text-muted">
                                {doctor.medicalLicenseNumber
                                  ? `${doctor.medicalLicenseNumber} · `
                                  : ''}
                                {modality === 'TELEMEDICINE'
                                  ? t('modalityTelemedicine')
                                  : slots[0].clinicLocation?.name ||
                                    translateDynamic(
                                      `appointment.place.${slots[0].place}`,
                                      slots[0].place
                                    )}
                              </small>
                            </div>
                          </div>
                          <span className="badge ms-pill-primary">
                            {t('nextAvailable')} {formatTime(slots[0].time)}
                          </span>
                        </div>

                        <div className="p-3">
                          <div className="small text-muted fw-semibold mb-2">
                            {t('selectTimeSlotHint')}
                          </div>
                          <div className="ms-slot-grid">
                            {slots.map((slot) => (
                              <button
                                type="button"
                                key={slot.id}
                                className="ms-slot-pill"
                                disabled={submitting}
                                onClick={() => void handleBookSlot(slot.id)}
                              >
                                {formatTime(slot.time)}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Waitlist compact option even when some slots exist */}
              <div className="card mt-4 bg-light">
                <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
                  <div>
                    <h6 className="mb-1 fw-bold">{t('joinWaitlistTitle')}</h6>
                    <small className="text-muted">{t('joinWaitlistSubtitle')}</small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    disabled={joiningWaitlist}
                    onClick={(e) => void handleJoinWaitlist(e)}
                  >
                    {t('joinWaitlistButton')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {step === 'confirmed' && bookedAppointment && (
        <div className="card border-success ms-animate-fade-up">
          <div className="card-body text-center py-5 px-4">
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
              style={{ width: 76, height: 76, backgroundColor: 'var(--ms-mint-soft)' }}
            >
              <i className="bi bi-calendar-check-fill fs-1 text-success" />
            </div>
            <h2 className="text-success mb-2">{t('bookingConfirmedTitle')}</h2>
            <p className="text-muted mb-4">{t('bookingConfirmedSubtitle')}</p>

            <div className="card mx-auto mb-4 text-start bg-light" style={{ maxWidth: 480 }}>
              <div className="card-body">
                <p className="mb-2">
                  <strong>{t('typeOfAppointment')}</strong>{' '}
                  {translateDynamic(
                    `appointment.type.${bookedAppointment.specialty ?? bookedAppointment.doctor.medicalSpecialty ?? 'GENERAL'}`,
                    bookedAppointment.specialty ?? 'GENERAL'
                  )}
                </p>
                <p className="mb-2">
                  <strong>{t('date')}</strong> {formatDate(bookedAppointment.date, language)}
                </p>
                <p className="mb-2">
                  <strong>{t('time')}</strong> {formatTime(bookedAppointment.time)}
                </p>
                <p className="mb-2">
                  <strong>{t('attendedBy')}</strong> {bookedAppointment.doctor.firstName}{' '}
                  {bookedAppointment.doctor.lastName}
                </p>
                <p className="mb-0">
                  <strong>{t('place')}</strong>{' '}
                  {bookedAppointment.modality === 'TELEMEDICINE'
                    ? t('modalityTelemedicine')
                    : bookedAppointment.clinicLocation?.name ||
                      translateDynamic(
                        `appointment.place.${bookedAppointment.place}`,
                        bookedAppointment.place
                      )}
                </p>
              </div>
            </div>

            <div className="d-flex flex-wrap justify-content-center gap-3">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() =>
                  downloadAppointmentIcs(
                    bookedAppointment,
                    currentSpec
                      ? getSpecialtyName(currentSpec)
                      : String(bookedAppointment.specialty ?? 'GENERAL'),
                    bookedAppointment.clinicLocation?.name ||
                      translateDynamic(
                        `appointment.place.${bookedAppointment.place}`,
                        bookedAppointment.place
                      ),
                    currentSpec?.slotDurationMinutes ?? 20
                  )
                }
              >
                <i className="bi bi-calendar-plus me-2" />
                {t('downloadIcsCalendar')}
              </button>
              <Link to="/patient/appointments" className="btn btn-primary">
                {t('goToMyAppointments')}
                <i className="bi bi-arrow-right ms-2" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
