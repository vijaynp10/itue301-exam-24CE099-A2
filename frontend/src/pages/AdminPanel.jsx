import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Filter,
  Loader2,
  ShieldCheck,
  Stethoscope,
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
            Oversee all clinic appointments across specialists and manage availability for every
            doctor in the clinic.
          </p>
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
