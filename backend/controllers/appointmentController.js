const crypto = require('crypto');
const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');

// Strict forward-only status transitions for doctors
const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

/**
 * Generates a unique appointment number (e.g. MS-1733645123456-4821).
 */
const generateAppointmentNo = () => {
  const randomDigits = crypto.randomInt(1000, 9999);
  return `MS-${Date.now()}-${randomDigits}`;
};

/**
 * Resolves the Doctor document associated with a logged-in doctor user.
 */
const findDoctorProfileForUser = async (userId) => {
  let doctorProfile = await Doctor.findOne({ userId });
  if (!doctorProfile) {
    const user = await User.findById(userId).lean();
    if (user) {
      doctorProfile = await Doctor.findOne({ name: user.name });
    }
  }
  return doctorProfile;
};

/**
 * POST /api/v1/appointments
 * Patient only: Books an appointment after validateAppointment middleware passes.
 * Computes fee on the server, prevents double-booking, saves, and emits appointment-booked.
 */
const bookAppointment = async (req, res, next) => {
  try {
    const { doctorId, timeSlot, visitType = 'in-person' } = req.body;
    const normalizedDate = req.normalizedAppointmentDate;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Selected doctor does not exist or is currently unavailable.',
      });
    }

    // Prevent double-booking on the same doctor, date (UTC midnight), and timeSlot
    const existingBooking = await Appointment.findOne({
      doctorId,
      date: normalizedDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor.',
      });
    }

    // Always compute payable fee on the server (ignore any client-sent fee)
    const computedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId: doctor._id,
      date: normalizedDate,
      timeSlot,
      visitType,
      fee: computedFee,
      status: 'booked',
    });

    // Fire asynchronous reminder event without waiting before sending 201 response
    appointmentEvents.emitAppointmentBooked({
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: normalizedDate,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      message: 'Appointment booked successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments/my
 * Patient only: Returns the logged-in patient's appointments sorted newest first.
 */
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * GET /api/v1/appointments
 * Doctor (own patients only) or Admin (all clinic appointments).
 */
const getAllAppointments = async (req, res, next) => {
  try {
    const query = {};

    if (req.user.role === 'doctor') {
      const doctorProfile = await findDoctorProfileForUser(req.user.id);
      if (!doctorProfile) {
        return res.status(200).json({
          success: true,
          appointments: [],
        });
      }
      query.doctorId = doctorProfile._id;
    }

    const appointments = await Appointment.find(query)
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone')
      .sort({ date: -1, timeSlot: 1 });

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Owner only: Cancels a booked appointment (returns 403 if not owner, 400 if not booked).
 */
const cancelAppointment = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own appointments.',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status "${appointment.status}". Only booked appointments can be cancelled.`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      message: 'Appointment cancelled successfully.',
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor only (own appointments only):
 * Moves an appointment strictly forward (booked -> checked-in -> in-consultation -> completed).
 */
const updateAppointmentStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid appointment ID format.',
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found.',
      });
    }

    const doctorProfile = await findDoctorProfileForUser(req.user.id);
    if (
      !doctorProfile ||
      appointment.doctorId.toString() !== doctorProfile._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only consult your own assigned patients.',
      });
    }

    const expectedNextStatus = NEXT_STATUS[appointment.status];
    if (!expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Appointment with status "${appointment.status}" cannot be moved further.`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus !== undefined && requestedStatus !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from "${appointment.status}" to "${requestedStatus}". Next allowed status is "${expectedNextStatus}".`,
      });
    }

    appointment.status = expectedNextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');

    return res.status(200).json({
      success: true,
      message: `Appointment moved to "${appointment.status}".`,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  getAllAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
