const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const {
    login,
    register,
    getBookings,
    getMealCounts,
    getDepartmentBreakdown,
    generatePDFReport
} = require('../controllers/adminController');

// Validation
const loginValidation = [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required')
];

const registerValidation = [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
];

// Public routes
router.post('/login', loginValidation, login);
router.post('/register', registerValidation, register);

// Protected routes (require JWT)
router.get('/bookings', authMiddleware, getBookings);
router.get('/meal-counts', authMiddleware, getMealCounts);
router.get('/department-breakdown', authMiddleware, getDepartmentBreakdown);
router.get('/report/pdf', authMiddleware, generatePDFReport);

module.exports = router;
