const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/User');

/**
 * Helper to sign a 1-hour JWT containing user id and role.
 */
const signAuthToken = (user) => {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
};

/**
 * POST /api/v1/auth/register
 * Public: Registers a new patient account. Always forces role = 'patient'.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    // Ignore any role sent in req.body; registration always creates a patient
    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: 'patient',
    });

    const token = signAuthToken(user);

    return res.status(201).json({
      success: true,
      message: 'Patient registered successfully.',
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * POST /api/v1/auth/login
 * Public: Verifies email & password and returns a 1h JWT. Never exposes password hash.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  register,
  login,
};
