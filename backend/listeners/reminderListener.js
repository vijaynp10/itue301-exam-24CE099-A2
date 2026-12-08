const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let isListenerRegistered = false;

/**
 * Registers the 'appointment-booked' listener once at server startup.
 * Simulates an asynchronous 2-second SMS reminder without blocking HTTP responses.
 */
const registerReminderListener = () => {
  if (isListenerRegistered) {
    return;
  }
  isListenerRegistered = true;

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const startTime = new Date().toISOString();
      const dateStr =
        payload.date instanceof Date
          ? payload.date.toISOString().split('T')[0]
          : String(payload.date);

      console.log(
        `[REMINDER] start | ${startTime} | Appointment ${payload.appointmentNo} | ${payload.doctorName} | ${dateStr} ${payload.timeSlot}`
      );

      // Simulate non-blocking 2-second SMS gateway call
      await delay(2000);

      const doneTime = new Date().toISOString();
      console.log(
        `[REMINDER] done  | ${doneTime} | SMS reminder sent for ${payload.appointmentNo} (${payload.doctorName}, ${dateStr} at ${payload.timeSlot})`
      );
    } catch (err) {
      // Never allow background listener errors to crash the Express server
      console.error(`[REMINDER] error | ${new Date().toISOString()} |`, err.message);
    }
  });
};

// Auto-register once when required in server.js
registerReminderListener();

module.exports = registerReminderListener;
