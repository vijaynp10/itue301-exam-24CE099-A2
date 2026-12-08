const NodeCache = require('node-cache');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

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
 * POST /api/v1/doctors
 * Admin only: Onboards a new doctor by creating both a User (role: 'doctor')
 * and a linked Doctor profile, then invalidating the doctors cache.
 * Public /auth/register remains strictly patient-only per Set B specification.
 */
const createDoctor = async (req, res, next) => {
  let createdUserId = null;

  try {
    const {
      name,
      email,
      phone,
      password,
      specialization,
      consultationFee,
      isAvailable = true,
    } = req.body;

    const doctorUser = await User.create({
      name,
      email,
      phone,
      password,
      role: 'doctor',
    });
    createdUserId = doctorUser._id;

    const doctor = await Doctor.create({
      userId: doctorUser._id,
      name,
      specialization,
      consultationFee: Number(consultationFee),
      isAvailable: Boolean(isAvailable),
    });

    doctorCache.del(DOCTORS_CACHE_KEY);

    return res.status(201).json({
      success: true,
      message: `${doctor.name} has been onboarded successfully.`,
      doctor,
      user: {
        id: doctorUser._id,
        name: doctorUser.name,
        email: doctorUser.email,
        phone: doctorUser.phone,
        role: doctorUser.role,
      },
    });
  } catch (err) {
    // Roll back the User record if Doctor validation fails so no orphan user remains
    if (createdUserId) {
      await User.findByIdAndDelete(createdUserId).catch(() => {});
    }
    return next(err);
  }
};

/**
 * PATCH /api/v1/doctors/:id
 * Doctor (own profile only) or Admin (any doctor):
 * Toggles (or sets) doctor availability and invalidates the doctors cache.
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

    // Doctors can only toggle their own availability; admins can toggle any doctor
    if (req.user.role === 'doctor') {
      let isOwnProfile =
        doctor.userId && doctor.userId.toString() === req.user.id;

      if (!isOwnProfile && !doctor.userId) {
        const loggedUser = await User.findById(req.user.id).lean();
        if (
          loggedUser &&
          loggedUser.name.trim().toLowerCase() === doctor.name.trim().toLowerCase()
        ) {
          isOwnProfile = true;
        }
      }

      if (!isOwnProfile) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: you can only update your own availability.',
        });
      }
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
      message: `${doctor.name} is now ${doctor.isAvailable ? 'available' : 'unavailable'}.`,
      doctor,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getDoctors,
  createDoctor,
  toggleDoctorAvailability,
};
