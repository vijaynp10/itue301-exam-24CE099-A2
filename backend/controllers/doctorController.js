const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');

// Shared in-memory cache with 60-second TTL for GET /api/v1/doctors
const doctorCache = new NodeCache({ stdTTL: 60 });
const DOCTORS_CACHE_KEY = 'doctors:all';

/**
 * GET /api/v1/doctors
 * Public: Lists all doctors with consultation fees.
 * Sets X-Cache: HIT when served from node-cache or MISS when loaded from MongoDB.
 */
const getDoctors = async (req, res, next) => {
  try {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);

    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        doctors: cachedDoctors,
      });
    }

    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      doctors,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor only: Toggles (or sets) doctor availability and invalidates the doctors cache.
 */
const toggleDoctorAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    const doctor = await Doctor.findById(id);

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found.',
      });
    }

    if (typeof req.body?.isAvailable === 'boolean') {
      doctor.isAvailable = req.body.isAvailable;
    } else {
      doctor.isAvailable = !doctor.isAvailable;
    }

    await doctor.save();

    // Invalidate cached doctor list so the next GET /doctors reflects updated availability
    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: `Doctor availability updated to ${doctor.isAvailable ? 'available' : 'unavailable'}.`,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  toggleDoctorAvailability,
};
