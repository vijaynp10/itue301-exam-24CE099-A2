import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CalendarCheck,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Filter,
  Loader2,
  Video,
} from 'lucide-react';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitTypeFilter, setVisitTypeFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    const fetchMyAppointments = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/api/v1/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error('Fetch failed');
        }

        const data = await response.json();
        if (!ignore) {
          setAppointments(data.appointments || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchMyAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((appt) => appt.appointmentNo === appointmentNo);
    if (!target) return;

    setActionMessage('');
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/v1/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Failed to cancel appointment.');
        return;
      }

      // Update only the modified appointment in local state (no full re-fetch)
      setAppointments((prev) =>
        prev.map((item) => (item._id === data.appointment._id ? data.appointment : item))
      );
      setActionMessage(`Appointment ${appointmentNo} has been cancelled.`);
    } catch {
      setError('Unable to cancel appointment right now. Please try again.');
    }
  };

  // Client-side filtering combining both dropdowns on the already-fetched array
  const filteredAppointments = appointments.filter(
    (appt) =>
      (statusFilter === 'All' || appt.status === statusFilter) &&
      (visitTypeFilter === 'All' || appt.visitType === visitTypeFilter)
  );

  const upcomingCount = appointments.filter((a) => a.status === 'booked').length;
  const videoCount = appointments.filter((a) => a.visitType === 'video').length;
  const completedCount = appointments.filter((a) => a.status === 'completed').length;

  return (
    <div>
      <section className="page-hero">
        <div>
          <span className="page-hero-kicker">
            <CalendarCheck size={14} />
            Patient Dashboard
          </span>
          <h1>My Appointments</h1>
          <p className="page-hero-sub">
            View your scheduled visits, filter instantly by status or consultation mode, and
            cancel upcoming booked slots.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/book" className="btn btn-hero">
            <CalendarPlus size={16} />
            Book New Slot
          </Link>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-icon stat-icon-navy">
            <CalendarCheck size={20} />
          </span>
          <div>
            <div className="stat-value">{appointments.length}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-teal">
            <Clock size={20} />
          </span>
          <div>
            <div className="stat-value">{upcomingCount}</div>
            <div className="stat-label">Upcoming Booked</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-amber">
            <Video size={20} />
          </span>
          <div>
            <div className="stat-value">{videoCount}</div>
            <div className="stat-label">Video Visits</div>
          </div>
        </div>

        <div className="stat-card">
          <span className="stat-icon stat-icon-green">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <div className="stat-value">{completedCount}</div>
            <div className="stat-label">Completed Visits</div>
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="form-group">
          <label htmlFor="statusFilter">
            <Filter size={14} />
            Filter by Status
          </label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="booked">booked</option>
            <option value="checked-in">checked-in</option>
            <option value="in-consultation">in-consultation</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="visitTypeFilter">
            <Video size={14} />
            Filter by Visit Type
          </label>
          <select
            id="visitTypeFilter"
            value={visitTypeFilter}
            onChange={(e) => setVisitTypeFilter(e.target.value)}
          >
            <option value="All">All</option>
            <option value="in-person">in-person</option>
            <option value="video">video</option>
          </select>
        </div>

        <div className="filter-count">
          Showing {filteredAppointments.length} of {appointments.length}
        </div>
      </div>

      {actionMessage && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{actionMessage}</span>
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
          <span>Loading your appointments…</span>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <CalendarCheck size={24} />
          </span>
          <h3>
            {appointments.length === 0
              ? 'No appointments booked yet'
              : 'No matching appointments'}
          </h3>
          <p>
            {appointments.length === 0
              ? 'Schedule your first consultation with one of our clinic specialists.'
              : 'Try resetting your status or visit-type filters to view all bookings.'}
          </p>
          {appointments.length === 0 ? (
            <Link to="/book" className="btn btn-primary btn-sm">
              <CalendarPlus size={15} />
              Book Appointment
            </Link>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setStatusFilter('All');
                setVisitTypeFilter('All');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="cards-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAppointmentsPage;
