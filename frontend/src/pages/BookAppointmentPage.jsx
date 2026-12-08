import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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

  // Derived directly during render (not stored in separate state)
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    setBookedAppointmentNo('');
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
      <div className="page-header">
        <h1>Book Clinic Appointment</h1>
        <p className="page-subtitle">
          Select a doctor, morning slot, and visit type (video visits receive a 20% discount).
        </p>
      </div>

      <div className="two-col-grid">
        <section className="panel">
          {submitError && <div className="alert alert-error">{submitError}</div>}
          {bookedAppointmentNo && (
            <div className="alert alert-success">
              Appointment booked successfully! Your appointment number is{' '}
              <strong>{bookedAppointmentNo}</strong>.
            </div>
          )}

          {doctorsLoading ? (
            <div className="loading-box">Loading doctors…</div>
          ) : doctorsError ? (
            <div className="alert alert-error">{doctorsError}</div>
          ) : (
            <form onSubmit={handleSubmit} className="form-stack">
              <div className="form-group">
                <label htmlFor="doctor">Doctor</label>
                <select
                  id="doctor"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                      {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                      {!doc.isAvailable ? ' [Unavailable]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="date">Appointment Date</label>
                <input
                  id="date"
                  type="date"
                  min={getTodayInputDate()}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="timeSlot">Time Slot</label>
                <select
                  id="timeSlot"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  required
                >
                  {ALLOWED_TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Visit Type</label>
                <div className="radio-row">
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="visitType"
                      value="in-person"
                      checked={visitType === 'in-person'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    In-Person (100%)
                  </label>
                  <label className="radio-option">
                    <input
                      type="radio"
                      name="visitType"
                      value="video"
                      checked={visitType === 'video'}
                      onChange={(e) => setVisitType(e.target.value)}
                    />
                    Video (80%)
                  </label>
                </div>
              </div>

              <div className="fee-banner">
                <span>Payable fee: ₹{payableFee !== null ? payableFee : '___'}</span>
                {visitType === 'video' && selectedDoctor && (
                  <small>20% video discount applied</small>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
              >
                {submitting ? 'Booking...' : 'Confirm Appointment'}
              </button>
            </form>
          )}
        </section>

        <aside className="panel">
          <h2 style={{ marginBottom: '0.75rem', fontSize: '1.15rem' }}>
            Clinic Doctor Directory
          </h2>
          {doctorsLoading ? (
            <div className="loading-box">Loading doctor directory…</div>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-item">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="doctor-meta">
                      {doc.specialization} · ₹{doc.consultationFee} (Video: ₹
                      {Math.round(doc.consultationFee * 0.8)})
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
