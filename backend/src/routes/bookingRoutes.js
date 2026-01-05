const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
    createBooking,
    modifyBooking,
    getBookingsByPsNumber,
    getBookingStatus
} = require('../controllers/bookingController');

// Validation middleware
const bookingValidation = [
    body('employeeName').trim().notEmpty().withMessage('Employee name is required'),
    body('psNumber').trim().notEmpty().withMessage('PS Number is required'),
    body('departmentCode').trim().notEmpty().withMessage('Department code is required'),
    body('dates').notEmpty().withMessage('At least one date is required')
];

const modifyValidation = [
    body('psNumber').trim().notEmpty().withMessage('PS Number is required'),
    body('date').notEmpty().withMessage('Date is required')
];

// Public routes (no auth required)
router.post('/', bookingValidation, createBooking);
router.put('/', modifyValidation, modifyBooking);
router.get('/status', getBookingStatus); // New route for checking status
router.get('/employee/:psNumber', getBookingsByPsNumber);

module.exports = router;
