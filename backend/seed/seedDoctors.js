require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'General Physician',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatologist',
    consultationFee: 750,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
  },
  {
    name: 'Dr. Kavita Nair',
    specialization: 'Pediatrician',
    consultationFee: 600,
    isAvailable: false,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    // Seed doctors idempotently by name
    for (const doc of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Ensured ${SEED_DOCTORS.length} doctors (including 1 unavailable).`);

    // Seed a demo doctor login account (role: 'doctor' cannot be set via /register)
    const doctorEmail = process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.local';
    const doctorPassword = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';

    const existingDoctorUser = await User.findOne({ email: doctorEmail });
    if (!existingDoctorUser) {
      await User.create({
        name: 'Dr. Aarav Mehta',
        email: doctorEmail,
        password: doctorPassword,
        phone: '9876543210',
        role: 'doctor',
      });
      console.log(`[SEED] Created doctor account: ${doctorEmail}`);
    } else {
      console.log(`[SEED] Doctor account already exists: ${doctorEmail}`);
    }

    await mongoose.connection.close();
    console.log('[SEED] Database seeding completed.');
    process.exit(0);
  } catch (err) {
    console.error('[SEED] Error seeding database:', err.message);
    process.exit(1);
  }
};

seedDatabase();
