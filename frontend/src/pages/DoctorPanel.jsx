import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  IndianRupee,
  Loader2,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NEXT_STATUS_LABEL = {
  booked: 'Mark Checked-In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
};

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

function DoctorPanel() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  const [myDoctorProfile, setMyDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let ignore = false;

    const loadDoctorWorkspace = async () => {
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
          throw new Error(apptData.message || docData.message || 'Failed to load doctor tools.');
        }

        if (!ignore) {
          const allDoctors = docData.doctors || [];
          const ownProfile =
            allDoctors.find(
              (doc) =>
                (doc.userId && user?.id && doc.userId === user.id) ||
                (user?.name && doc.name.toLowerCase() === user.name.toLowerCase())
            ) || null;

          setMyDoctorProfile(ownProfile);
          setAppointments(apptData.appointments || []);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load doctor panel data.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadDoctorWorkspace();
    return () => {
      ignore = true;
    };
  }, [user, token, logout, navigate]);

  const handleToggleOwnAvailability = async () => {
    if (!myDoctorProfile) return;
    setFeedback('');
    setError('');

    try {
      const res = await fetch(`${API_URL}/api/v1/doctors/${myDoctorProfile._id}`, {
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
        setError(data.message || 'Could not update your availability.');
        return;
      }

      setMyDoctorProfile(data.doctor);
      setFeedback(data.message || 'Availability updated.');
    } catch {
      setError('Failed to update availability.');
    }
  };

  const handleAdvanceStatus = async (appointmentId) => {
    setFeedback('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/appointments/${appointmentId}/status`, {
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
        setError(data.message || 'Could not advance appointment status.');
        return;
      }

      setAppointments((prev) =>
        prev.map((appt) => (appt._id === data.appointment._id ? data.appointment : appt))
      );
      setFeedback(data.message || 'Appointment status updated.');
    } catch {
      setError('Failed to update appointment status.');
    }
  };

  const activeQueueCount = appointments.filter((a) =>
    ['booked', 'checked-in', 'in-consultation'].includes(a.status)
  ).length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <div>
      <section className="page-hero">
        <div>
          <span className="page-hero-kicker">
            <Stethoscope size={14} />
            Doctor Workspace · {myDoctorProfile?.specialization || 'Specialist'}
          </span>
          <h1>Welcome, {myDoctorProfile?.name || user?.name || 'Doctor'}</h1>
          <p className="page-hero-sub">
            Manage your own patient consultation queue and toggle your clinic availability status.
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
            <div className="stat-label">My Total Patients</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-amber">
            <Activity size={20} />
          </span>
          <div>
            <div className="stat-value">{activeQueueCount}</div>
            <div className="stat-label">Waiting / Active</div>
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
            <UserCheck size={20} />
          </span>
          <div>
            <div className="stat-value">
              {myDoctorProfile ? (myDoctorProfile.isAvailable ? 'Online' : 'Away') : '--'}
            </div>
            <div className="stat-label">My Availability</div>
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
          <span>Loading your doctor workspace…</span>
        </div>
      ) : (
        <div className="two-col-grid">
          <section className="panel">
            <div className="panel-header">
              <h2 className="panel-title">
                <ClipboardList size={19} />
                My Patient Consultation Queue
              </h2>
            </div>

            {appointments.length === 0 ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <ClipboardList size={22} />
                </span>
                <h3>No patients in your queue</h3>
                <p>Appointments booked specifically with you will appear here.</p>
              </div>
            ) : (
              <div className="doctor-list">
                {appointments.map((appt) => {
                  const nextAction = NEXT_STATUS_LABEL[appt.status];
                  const badgeClass = STATUS_BADGE_MAP[appt.status] || 'badge-grey';
                  return (
                    <div key={appt._id} className="doctor-item">
                      <div>
                        <div className="doctor-name">
                          {appt.appointmentNo} · {appt.patientId?.name || 'Patient'}
                        </div>
                        <div className="doctor-meta">
                          {formatDate(appt.date)} at {appt.timeSlot} · {appt.visitType} · ₹
                          {appt.fee}
                        </div>
                        <div style={{ marginTop: '0.35rem' }}>
                          <span className={`status-badge ${badgeClass}`}>{appt.status}</span>
                        </div>
                      </div>
                      {nextAction && (
                        <button
                          type="button"
                          className="btn btn-teal btn-sm"
                          onClick={() => handleAdvanceStatus(appt._id)}
                        >
                          {nextAction}
                          <ArrowRight size={14} />
                        </button>
                      )}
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
                My Availability Profile
              </h2>
            </div>

            {!myDoctorProfile ? (
              <div className="empty-state">
                <span className="empty-icon">
                  <Stethoscope size={22} />
                </span>
                <h3>No linked doctor profile</h3>
                <p>Ask the clinic admin to link your user account to a Doctor record.</p>
              </div>
            ) : (
              <div className="doctor-list">
                <div className="doctor-item is-selected">
                  <div>
                    <div className="doctor-name">{myDoctorProfile.name}</div>
                    <div className="doctor-meta">
                      {myDoctorProfile.specialization} ·{' '}
                      <IndianRupee size={12} style={{ verticalAlign: 'middle' }} />
                      {myDoctorProfile.consultationFee}
                    </div>
                    <div style={{ marginTop: '0.45rem' }}>
                      <span
                        className={`status-badge ${
                          myDoctorProfile.isAvailable ? 'badge-green' : 'badge-grey'
                        }`}
                      >
                        {myDoctorProfile.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${
                      myDoctorProfile.isAvailable ? 'btn-outline' : 'btn-primary'
                    }`}
                    onClick={handleToggleOwnAvailability}
                  >
                    {myDoctorProfile.isAvailable ? 'Set Unavailable' : 'Set Available'}
                  </button>
                </div>
                <p className="doctor-meta" style={{ padding: '0 0.25rem' }}>
                  Note: You can only manage your own availability and your own assigned patients.
                  Clinic-wide doctor management is restricted to the Admin role.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default DoctorPanel;
