import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  IndianRupee,
  Loader2,
  Stethoscope,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayInputDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getInitials(name) {
  return (name || 'DR')
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayInputDate());
  const [timeSlot, setTimeSlot] = useState(ALLOWED_TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let ignore = false;

    const loadDoctors = async () => {
      setDoctorsLoading(true);
      setDoctorsError('');
      try {
        const res = await fetch(`${API_URL}/api/v1/doctors`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || 'Failed to load doctors.');
        }

        if (!ignore) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          } else if (list.length > 0) {
            setDoctorId(list[0]._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setDoctorsError(err.message || 'Unable to load doctor list.');
        }
      } finally {
        if (!ignore) {
          setDoctorsLoading(false);
        }
      }
    };

    loadDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derived directly during render (never stored in separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const validateBookingForm = () => {
    const errors = {};
    const today = getTodayInputDate();

    if (!doctorId || !selectedDoctor) {
      errors.doctorId = 'Please select a doctor.';
    } else if (!selectedDoctor.isAvailable) {
      errors.doctorId = 'Selected doctor is currently unavailable.';
    }

    if (!date) {
      errors.date = 'Please choose an appointment date.';
    } else if (date < today) {
      errors.date = 'Appointment date cannot be in the past.';
    }

    if (!ALLOWED_TIME_SLOTS.includes(timeSlot)) {
      errors.timeSlot = 'Please select a valid morning time slot.';
    }

    if (!['in-person', 'video'].includes(visitType)) {
      errors.visitType = 'Please choose a valid visit type.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointmentNo('');

    if (!validateBookingForm()) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        setSubmitError(data.message || 'Unable to book appointment.');
        return;
      }

      setBookedAppointmentNo(data.appointment?.appointmentNo || '');
    } catch {
      setSubmitError('Network error while booking appointment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-hero">
        <div>
          <span className="page-hero-kicker">
            <CalendarPlus size={14} />
            New Consultation
          </span>
          <h1>Book Clinic Appointment</h1>
          <p className="page-hero-sub">
            Choose an available specialist, morning slot, and consultation mode. Video
            appointments automatically include a 20% fee discount.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/my-appointments" className="btn btn-hero">
            View My Appointments
          </Link>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Stethoscope size={19} />
              Appointment Details
            </h2>
          </div>

          {submitError && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{submitError}</span>
            </div>
          )}

          {bookedAppointmentNo && (
            <div className="alert alert-success">
              <CheckCircle2 size={18} />
              <span>
                Appointment confirmed! Your booking reference is{' '}
                <strong>{bookedAppointmentNo}</strong>.
              </span>
            </div>
          )}

          {doctorsLoading ? (
            <div className="loading-box">
              <Loader2 size={26} className="spin-icon" />
              <span>Loading clinic doctors…</span>
            </div>
          ) : doctorsError ? (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{doctorsError}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="form-stack" noValidate>
              <div className="form-group">
                <label htmlFor="doctor">
                  <Stethoscope size={14} />
                  Select Doctor
                </label>
                <select
                  id="doctor"
                  className={fieldErrors.doctorId ? 'input-error' : ''}
                  value={doctorId}
                  onChange={(e) => {
                    setDoctorId(e.target.value);
                    setFieldErrors((prev) => ({ ...prev, doctorId: '' }));
                  }}
                  required
                >
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
                {fieldErrors.doctorId && (
                  <span className="field-error">{fieldErrors.doctorId}</span>
                )}
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <label htmlFor="date">
                    <Calendar size={14} />
                    Appointment Date
                  </label>
                  <input
                    id="date"
                    type="date"
                    className={fieldErrors.date ? 'input-error' : ''}
                    min={getTodayInputDate()}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, date: '' }));
                    }}
                    required
                  />
                  {fieldErrors.date && <span className="field-error">{fieldErrors.date}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="timeSlot">
                    <Clock size={14} />
                    Morning Time Slot
                  </label>
                  <select
                    id="timeSlot"
                    className={fieldErrors.timeSlot ? 'input-error' : ''}
                    value={timeSlot}
                    onChange={(e) => {
                      setTimeSlot(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, timeSlot: '' }));
                    }}
                    required
                  >
                    {ALLOWED_TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.timeSlot && (
                    <span className="field-error">{fieldErrors.timeSlot}</span>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="visit-grid">
                  <label
                    className={`visit-card ${visitType === 'in-person' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span className="visit-card-icon">
                      <Building2 size={17} />
                    </span>
                    <span>
                      <div className="visit-card-title">In-Person Visit</div>
                      <div className="visit-card-sub">Standard clinic consultation</div>
                    </span>
                  </label>

                  <label className={`visit-card ${visitType === 'video' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    <span className="visit-card-icon">
                      <Video size={17} />
                    </span>
                    <span>
                      <div className="visit-card-title">Video Consultation</div>
                      <div className="visit-card-sub">Save 20% on consultation fee</div>
                    </span>
                  </label>
                </div>
              </div>

              <div className="fee-banner">
                <div>
                  <div style={{ fontSize: '0.78rem', opacity: 0.85 }}>Live Consultation Total</div>
                  <div className="fee-amount">
                    Payable fee: ₹{payableFee !== null ? payableFee : '___'}
                  </div>
                </div>
                {visitType === 'video' && selectedDoctor ? (
                  <span className="fee-discount-pill">20% Video Savings</span>
                ) : (
                  <IndianRupee size={22} style={{ opacity: 0.8 }} />
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="spin-icon" />
                    Confirming Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />
                    Confirm Appointment
                  </>
                )}
              </button>
            </form>
          )}
        </section>

        <aside className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <Stethoscope size={19} />
              Clinic Doctor Directory
            </h2>
          </div>

          {doctorsLoading ? (
            <div className="loading-box">
              <Loader2 size={24} className="spin-icon" />
              <span>Loading specialists…</span>
            </div>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div
                  key={doc._id}
                  className={`doctor-item ${doc._id === doctorId ? 'is-selected' : ''}`}
                >
                  <div className="doctor-profile">
                    <span className="doctor-avatar">{getInitials(doc.name)}</span>
                    <div>
                      <div className="doctor-name">{doc.name}</div>
                      <div className="doctor-meta">
                        {doc.specialization} · In-person ₹{doc.consultationFee} · Video ₹
                        {Math.round(doc.consultationFee * 0.8)}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`status-badge ${doc.isAvailable ? 'badge-green' : 'badge-grey'}`}
                  >
                    {doc.isAvailable ? 'Available' : 'Unavailable'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default BookAppointmentPage;
