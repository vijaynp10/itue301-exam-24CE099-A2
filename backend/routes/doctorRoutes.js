const express = require('express');
const {
  getDoctors,
  toggleDoctorAvailability,
} = require('../controllers/doctorController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.get('/', getDoctors);
router.patch('/:id', authGuard, authorize('doctor', 'admin'), toggleDoctorAvailability);

module.exports = router;
