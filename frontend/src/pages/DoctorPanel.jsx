import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const NEXT_STATUS_LABEL = {
  booked: 'Mark Checked-In',
  'checked-in': 'Start Consultation',
  'in-consultation': 'Mark Completed',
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
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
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
          setDoctors(docData.doctors || []);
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

  return (
    <div>
      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="page-subtitle">
          Manage clinic doctor availability and move patient visits through consultation stages.
        </p>
      </div>

      {feedback && <div className="alert alert-success">{feedback}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-box">Loading doctor workspace…</div>
      ) : (
        <div className="two-col-grid">
          <section className="panel">
            <h2 style={{ marginBottom: '0.85rem', fontSize: '1.15rem' }}>
              Patient Visit Status Queue
            </h2>
            {appointments.length === 0 ? (
              <p className="page-subtitle">No appointments found in the clinic queue yet.</p>
            ) : (
              <div className="doctor-list">
                {appointments.map((appt) => {
                  const nextAction = NEXT_STATUS_LABEL[appt.status];
                  return (
                    <div key={appt._id} className="doctor-item">
                      <div>
                        <strong>
                          {appt.appointmentNo} · {appt.patientId?.name || 'Patient'}
                        </strong>
                        <div className="doctor-meta">
                          {appt.doctorId?.name || 'Doctor'} · {formatDate(appt.date)} at{' '}
                          {appt.timeSlot} · {appt.visitType} · Status: <strong>{appt.status}</strong>
                        </div>
                      </div>
                      {nextAction ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleAdvanceStatus(appt._id)}
                        >
                          {nextAction}
                        </button>
                      ) : (
                        <span className="status-badge badge-grey">{appt.status}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="panel">
            <h2 style={{ marginBottom: '0.85rem', fontSize: '1.15rem' }}>
              Doctor Availability Controls
            </h2>
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-item">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="doctor-meta">
                      {doc.specialization} · ₹{doc.consultationFee}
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

export default DoctorPanel;
