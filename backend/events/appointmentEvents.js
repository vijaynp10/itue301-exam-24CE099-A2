const EventEmitter = require('events');

/**
 * Custom EventEmitter class for MediSlot appointment lifecycle events.
 */
class AppointmentEmitter extends EventEmitter {
  /**
   * Emits 'appointment-booked' with booking details after persistence.
   * @param {{ appointmentNo: string, doctorName: string, date: Date|string, timeSlot: string }} details
   */
  emitAppointmentBooked(details) {
    this.emit('appointment-booked', details);
  }
}

// Export a single shared instance across the application
const appointmentEvents = new AppointmentEmitter();

module.exports = appointmentEvents;
