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
    email: process.env.SEED_DOCTOR_EMAIL || 'doctor@medislot.local',
    phone: '9876543210',
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatologist',
    consultationFee: 750,
    isAvailable: true,
    email: 'priya@medislot.local',
    phone: '9876543211',
  },
  {
    name: 'Dr. Rohan Patel',
    specialization: 'Cardiologist',
    consultationFee: 1200,
    isAvailable: true,
    email: 'rohan@medislot.local',
    phone: '9876543212',
  },
  {
    name: 'Dr. Kavita Nair',
    specialization: 'Pediatrician',
    consultationFee: 600,
    isAvailable: false,
    email: 'kavita@medislot.local',
    phone: '9876543213',
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const doctorPassword = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';

    // Ensure a User (role: 'doctor') and linked Doctor profile exist for each specialist
    for (const doc of SEED_DOCTORS) {
      let doctorUser = await User.findOne({ email: doc.email });
      if (!doctorUser) {
        doctorUser = await User.create({
          name: doc.name,
          email: doc.email,
          password: doctorPassword,
          phone: doc.phone,
          role: 'doctor',
        });
        console.log(`[SEED] Created doctor login: ${doc.email}`);
      } else {
        console.log(`[SEED] Doctor login exists: ${doc.email}`);
      }

      await Doctor.findOneAndUpdate(
        { name: doc.name },
        {
          $set: {
            userId: doctorUser._id,
            name: doc.name,
            specialization: doc.specialization,
            consultationFee: doc.consultationFee,
            isAvailable: doc.isAvailable,
          },
        },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`[SEED] Ensured ${SEED_DOCTORS.length} linked doctors (including 1 unavailable).`);

    // Ensure Admin login account exists
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@medislot.local';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      await User.create({
        name: 'Clinic Admin',
        email: adminEmail,
        password: adminPassword,
        phone: '9876500001',
        role: 'admin',
      });
      console.log(`[SEED] Created admin login: ${adminEmail}`);
    } else {
      console.log(`[SEED] Admin login exists: ${adminEmail}`);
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
