import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Filter,
  IndianRupee,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const STATUS_BADGE_MAP = {
  booked: 'badge-blue',
  'checked-in': 'badge-teal',
  'in-consultation': 'badge-orange',
  completed: 'badge-green',
  cancelled: 'badge-grey',
};

function formatDate(isoDate) {
  if (!isoDate) return '--';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return String(isoDate);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function AdminPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Admin doctor onboarding form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [docName, setDocName] = useState('');
  const [docEmail, setDocEmail] = useState('');
  const [docPhone, setDocPhone] = useState('');
  const [docPassword, setDocPassword] = useState('');
  const [docSpec, setDocSpec] = useState('');
  const [docFee, setDocFee] = useState('500');
  const [docFormErrors, setDocFormErrors] = useState({});
  const [creatingDoctor, setCreatingDoctor] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadAdminDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch(`${API_URL}/api/v1/doctors`),
          fetch(`${API_URL}/api/v1/appointments`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        if (apptRes.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        const docData = await docRes.json();
        const apptData = await apptRes.json();

        if (!docRes.ok || !apptRes.ok) {
          throw new Error(apptData.message || docData.message || 'Failed to load admin data.');
        }

        if (!ignore) {
          setDoctors(docData.doctors || []);
          setAppointments(apptData.appointments || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load admin dashboard.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadAdminDashboard();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleToggleAvailability = async (doctorId) => {
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${doctorId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update doctor availability.');
        return;
      }

      setDoctors((prev) =>
        prev.map((doc) => (doc._id === data.doctor._id ? data.doctor : doc))
      );
      setFeedback(data.message || 'Doctor availability updated.');
    } catch {
      setError('Failed to update availability.');
    }
  };

  const validateDoctorForm = () => {
    const errors = {};
    const feeValue = Number(docFee);

    if (docName.trim().length < 2) {
      errors.docName = 'Doctor name must be at least 2 characters.';
    }
    if (docSpec.trim().length < 2) {
      errors.docSpec = 'Specialization must be at least 2 characters.';
    }
    if (!/^\S+@\S+\.\S+$/.test(docEmail.trim())) {
      errors.docEmail = 'Please enter a valid email address.';
    }
    if (!/^\d{10}$/.test(docPhone.trim())) {
      errors.docPhone = 'Phone number must be exactly 10 digits.';
    }
    if (docPassword.length < 6) {
      errors.docPassword = 'Password must be at least 6 characters.';
    }
    if (!Number.isFinite(feeValue) || feeValue < 100 || feeValue > 5000) {
      errors.docFee = 'Consultation fee must be between ₹100 and ₹5000.';
    }

    setDocFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');

    if (!validateDoctorForm()) {
      return;
    }

    setCreatingDoctor(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/doctors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: docName.trim(),
          email: docEmail.trim(),
          phone: docPhone.trim(),
          password: docPassword,
          specialization: docSpec.trim(),
          consultationFee: Number(docFee),
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Failed to register new doctor.');
        return;
      }

      setDoctors((prev) =>
        [...prev, data.doctor].sort((a, b) => a.name.localeCompare(b.name))
      );
      setFeedback(
        `${data.doctor.name} onboarded! They can now log in using ${data.user.email}.`
      );
      setDocName('');
      setDocEmail('');
      setDocPhone('');
      setDocPassword('');
      setDocSpec('');
      setDocFee('500');
      setShowAddForm(false);
    } catch {
      setError('Network error while creating doctor account.');
    } finally {
      setCreatingDoctor(false);
    }
  };

  const filteredAppointments = appointments.filter(
    (appt) => doctorFilter === 'All' || appt.doctorId?._id === doctorFilter
  );

  const activeQueueCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;
  const availableDocsCount = doctors.filter((d) => d.isAvailable).length;

  return (
    <div>
      <section className="page-hero">
        <div>
          <span className="page-hero-kicker">
            <ShieldCheck size={14} />
            Clinic Administration
          </span>
          <h1>Admin Control Center</h1>
          <p className="page-hero-sub">
            Oversee all clinic appointments, manage doctor availability, and onboard new
            specialists with linked doctor accounts.
          </p>
        </div>
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-hero"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <UserPlus size={16} />
            {showAddForm ? 'Close Form' : 'Onboard New Doctor'}
          </button>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-navy">
            <ClipboardList size={20} />
          </span>
          <div>
            <div className="stat-value">{appointments.length}</div>
            <div className="stat-label">All Clinic Bookings</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-amber">
            <Activity size={20} />
          </span>
          <div>
            <div className="stat-value">{activeQueueCount}</div>
            <div className="stat-label">Active Queue</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-green">
            <CalendarCheck size={20} />
          </span>
          <div>
            <div className="stat-value">{completedCount}</div>
            <div className="stat-label">Completed Visits</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-teal">
            <Users size={20} />
          </span>
          <div>
            <div className="stat-value">
              {availableDocsCount}/{doctors.length}
            </div>
            <div className="stat-label">Doctors Available</div>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {showAddForm && (
        <section className="panel" style={{ marginBottom: '1.5rem' }}>
          <div className="panel-header">
            <h2 className="panel-title">
              <UserPlus size={19} />
              Onboard New Clinic Doctor
            </h2>
          </div>

          <form onSubmit={handleCreateDoctor} className="form-stack" noValidate>
            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="docName">Doctor Name</label>
                <div className="input-wrap">
                  <Stethoscope size={16} className="input-icon" />
                  <input
                    id="docName"
                    type="text"
                    className={docFormErrors.docName ? 'input-error' : ''}
                    value={docName}
                    onChange={(e) => {
                      setDocName(e.target.value);
                      setDocFormErrors((p) => ({ ...p, docName: '' }));
                    }}
                    placeholder="Dr. Neha Verma"
                    required
                  />
                </div>
                {docFormErrors.docName && (
                  <span className="field-error">{docFormErrors.docName}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="docSpec">Specialization</label>
                <input
                  id="docSpec"
                  type="text"
                  className={docFormErrors.docSpec ? 'input-error' : ''}
                  value={docSpec}
                  onChange={(e) => {
                    setDocSpec(e.target.value);
                    setDocFormErrors((p) => ({ ...p, docSpec: '' }));
                  }}
                  placeholder="Orthopedic"
                  required
                />
                {docFormErrors.docSpec && (
                  <span className="field-error">{docFormErrors.docSpec}</span>
                )}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="docEmail">Doctor Login Email</label>
                <div className="input-wrap">
                  <Mail size={16} className="input-icon" />
                  <input
                    id="docEmail"
                    type="email"
                    className={docFormErrors.docEmail ? 'input-error' : ''}
                    value={docEmail}
                    onChange={(e) => {
                      setDocEmail(e.target.value);
                      setDocFormErrors((p) => ({ ...p, docEmail: '' }));
                    }}
                    placeholder="neha@medislot.local"
                    required
                  />
                </div>
                {docFormErrors.docEmail && (
                  <span className="field-error">{docFormErrors.docEmail}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="docPhone">Phone (10 digits)</label>
                <div className="input-wrap">
                  <Phone size={16} className="input-icon" />
                  <input
                    id="docPhone"
                    type="tel"
                    maxLength={10}
                    className={docFormErrors.docPhone ? 'input-error' : ''}
                    value={docPhone}
                    onChange={(e) => {
                      setDocPhone(e.target.value.replace(/\D/g, ''));
                      setDocFormErrors((p) => ({ ...p, docPhone: '' }));
                    }}
                    placeholder="9876543219"
                    required
                  />
                </div>
                {docFormErrors.docPhone && (
                  <span className="field-error">{docFormErrors.docPhone}</span>
                )}
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label htmlFor="docPassword">Initial Password</label>
                <div className="input-wrap">
                  <Lock size={16} className="input-icon" />
                  <input
                    id="docPassword"
                    type="password"
                    minLength={6}
                    className={docFormErrors.docPassword ? 'input-error' : ''}
                    value={docPassword}
                    onChange={(e) => {
                      setDocPassword(e.target.value);
                      setDocFormErrors((p) => ({ ...p, docPassword: '' }));
                    }}
                    placeholder="Minimum 6 characters"
                    required
                  />
                </div>
                {docFormErrors.docPassword && (
                  <span className="field-error">{docFormErrors.docPassword}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="docFee">Consultation Fee (₹100 – ₹5000)</label>
                <div className="input-wrap">
                  <IndianRupee size={16} className="input-icon" />
                  <input
                    id="docFee"
                    type="number"
                    min={100}
                    max={5000}
                    className={docFormErrors.docFee ? 'input-error' : ''}
                    value={docFee}
                    onChange={(e) => {
                      setDocFee(e.target.value);
                      setDocFormErrors((p) => ({ ...p, docFee: '' }));
                    }}
                    required
                  />
                </div>
                {docFormErrors.docFee && (
                  <span className="field-error">{docFormErrors.docFee}</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowAddForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={creatingDoctor}>
                {creatingDoctor ? (
                  <>
                    <Loader2 size={16} className="spin-icon" />
                    Creating Doctor...
                  </>
                ) : (
                  <>
                    <UserPlus size={16} />
                    Create Doctor Account
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="loading-box">
          <Loader2 size={28} className="spin-icon" />
          <span>Loading admin control center…</span>
        </div>
      ) : (
        <div className="two-col-grid">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                <ClipboardList size={19} />
                Clinic-Wide Appointments
              </h2>
              <div className="form-group" style={{ minWidth: '185px' }}>
                <select
                  aria-label="Filter by doctor"
                  value={doctorFilter}
                  onChange={(e) => setDoctorFilter(e.target.value)}
                >
                  <option value="All">All Doctors</option>
                  {doctors.map((doc) => (
                    <option key={doc._id} value={doc._id}>
                      {doc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <Filter size={22} />
                </span>
                <h3>No appointments found</h3>
                <p>No bookings match the selected doctor filter.</p>
              </div>
            ) : (
              <div className="doctor-list">
                {filteredAppointments.map((appt) => {
                  const badgeClass = STATUS_BADGE_MAP[appt.status] || 'badge-grey';
                  return (
                    <div key={appt._id} className="doctor-item">
                      <div>
                        <div className="doctor-name">
                          {appt.appointmentNo} · {appt.patientId?.name || 'Patient'}
                        </div>
                        <div className="doctor-meta">
                          {appt.doctorId?.name || 'Doctor'} ({appt.doctorId?.specialization || ''})
                          · {formatDate(appt.date)} at {appt.timeSlot} · {appt.visitType} · ₹
                          {appt.fee}
                        </div>
                      </div>
                      <span className={`status-badge ${badgeClass}`}>{appt.status}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                <Stethoscope size={19} />
                All Doctors Availability
              </h2>
            </div>

            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-item">
                  <div>
                    <div className="doctor-name">{doc.name}</div>
                    <div className="doctor-meta">
                      {doc.specialization} · ₹{doc.consultationFee}
                    </div>
                    <div style={{ marginTop: '0.35rem' }}>
                      <span
                        className={`status-badge ${
                          doc.isAvailable ? 'badge-green' : 'badge-grey'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${doc.isAvailable ? 'btn-outline' : 'btn-primary'}`}
                    onClick={() => handleToggleAvailability(doc._id)}
                  >
                    {doc.isAvailable ? 'Set Unavailable' : 'Set Available'}
                  </button>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
