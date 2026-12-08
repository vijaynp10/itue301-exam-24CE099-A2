import { Calendar, Clock, IndianRupee, Video, XCircle, Building2 } from 'lucide-react';

const STATUS_COLOR_MAP = {
  booked: 'badge-blue',
  'checked-in': 'badge-teal',
  'in-consultation': 'badge-orange',
  completed: 'badge-green',
  cancelled: 'badge-grey',
};

/**
 * Formats an ISO date or Date string into DD/MM/YYYY using UTC date parts.
 */
function formatDateDDMMYYYY(value) {
  if (!value) return '--/--/----';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);

  const day = String(parsed.getUTCDate()).padStart(2, '0');
  const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

/**
 * Presentational component for displaying a single appointment.
 * Receives data and onCancel callback as props; never calls the API directly.
 */
function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusBadgeClass = STATUS_COLOR_MAP[status] || 'badge-grey';

  return (
    <article className="appointment-card">
      <div className="card-header">
        <div>
          <span className="appt-no">{appointmentNo}</span>
          <h3 className="doctor-title">{doctorName}</h3>
        </div>
        <div className="badge-group">
          {visitType === 'video' && (
            <span className="video-tag">
              <Video size={12} />
              VIDEO
            </span>
          )}
          <span className={`status-badge ${statusBadgeClass}`}>{status}</span>
        </div>
      </div>

      <div className="card-details">
        <div className="detail-item">
          <span className="detail-label">
            <Calendar size={13} />
            Date
          </span>
          <span className="detail-value">{formatDateDDMMYYYY(date)}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">
            <Clock size={13} />
            Time Slot
          </span>
          <span className="detail-value">{timeSlot}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">
            {visitType === 'video' ? <Video size={13} /> : <Building2 size={13} />}
            Visit Type
          </span>
          <span className="detail-value">{visitType}</span>
        </div>
        <div className="detail-item">
          <span className="detail-label">
            <IndianRupee size={13} />
            Consultation Fee
          </span>
          <span className="detail-value">₹{fee}</span>
        </div>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onCancel && onCancel(appointmentNo)}
          >
            <XCircle size={15} />
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}

export default AppointmentCard;
