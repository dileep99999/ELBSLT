const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Booking = require('../models/Booking');
const PDFDocument = require('pdfkit');

/**
 * Admin login
 */
const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        const admin = await Admin.findOne({ username: username.toLowerCase() });
        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials.'
            });
        }

        const token = jwt.sign(
            { id: admin._id },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
        );

        res.json({
            success: true,
            message: 'Login successful.',
            token,
            admin: { id: admin._id, username: admin.username }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error during login.',
            error: error.message
        });
    }
};

/**
 * Register new admin (protected - for initial setup only)
 */
const register = async (req, res) => {
    try {
        const { username, password } = req.body;

        const existingAdmin = await Admin.findOne({ username: username.toLowerCase() });
        if (existingAdmin) {
            return res.status(400).json({
                success: false,
                message: 'Admin username already exists.'
            });
        }

        const admin = await Admin.create({ username, password });

        res.status(201).json({
            success: true,
            message: 'Admin registered successfully.',
            admin: { id: admin._id, username: admin.username }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error during registration.',
            error: error.message
        });
    }
};

/**
 * Get bookings for a specific date or date range
 */
const getBookings = async (req, res) => {
    try {
        const { date, startDate, endDate } = req.query;

        let query = {};

        if (date) {
            const queryDate = new Date(date);
            queryDate.setHours(0, 0, 0, 0);
            const nextDay = new Date(queryDate);
            nextDay.setDate(nextDay.getDate() + 1);
            query.date = { $gte: queryDate, $lt: nextDay };
        } else if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            query.date = { $gte: start, $lte: end };
        }

        const bookings = await Booking.find(query).sort({ date: 1, departmentCode: 1 });

        res.json({
            success: true,
            count: bookings.length,
            data: bookings
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while fetching bookings.',
            error: error.message
        });
    }
};

/**
 * Get meal count analysis for a date or date range
 * - Breakfast count = employees who booked breakfast (only-breakfast + both-meals)
 * - Lunch count = employees who booked lunch (only-lunch + both-meals)
 */
const getMealCounts = async (req, res) => {
    try {
        const { date, startDate, endDate } = req.query;

        let matchQuery = {};

        if (date) {
            const queryDate = new Date(date);
            queryDate.setHours(0, 0, 0, 0);
            const nextDay = new Date(queryDate);
            nextDay.setDate(nextDay.getDate() + 1);
            matchQuery.date = { $gte: queryDate, $lt: nextDay };
        } else if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchQuery.date = { $gte: start, $lte: end };
        }

        // Aggregate meal counts per date
        const mealCounts = await Booking.aggregate([
            { $match: matchQuery },
            {
                $group: {
                    _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
                    breakfastCount: { $sum: { $cond: ['$breakfast', 1, 0] } },
                    lunchCount: { $sum: { $cond: ['$lunch', 1, 0] } },
                    totalBookings: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Calculate totals
        const totals = mealCounts.reduce((acc, day) => {
            acc.totalBreakfast += day.breakfastCount;
            acc.totalLunch += day.lunchCount;
            acc.totalBookings += day.totalBookings;
            return acc;
        }, { totalBreakfast: 0, totalLunch: 0, totalBookings: 0 });

        res.json({
            success: true,
            data: {
                byDate: mealCounts,
                totals
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while fetching meal counts.',
            error: error.message
        });
    }
};

/**
 * Get department-wise breakdown
 */
const getDepartmentBreakdown = async (req, res) => {
    try {
        const { date, startDate, endDate } = req.query;

        let matchQuery = {};

        if (date) {
            const queryDate = new Date(date);
            queryDate.setHours(0, 0, 0, 0);
            const nextDay = new Date(queryDate);
            nextDay.setDate(nextDay.getDate() + 1);
            matchQuery.date = { $gte: queryDate, $lt: nextDay };
        } else if (startDate && endDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            matchQuery.date = { $gte: start, $lte: end };
        }

        const departmentBreakdown = await Booking.aggregate([
            { $match: matchQuery },
            {
                $group: {
                    _id: '$departmentCode',
                    breakfastCount: { $sum: { $cond: ['$breakfast', 1, 0] } },
                    lunchCount: { $sum: { $cond: ['$lunch', 1, 0] } },
                    totalBookings: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        res.json({
            success: true,
            data: departmentBreakdown
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while fetching department breakdown.',
            error: error.message
        });
    }
};

/**
 * Generate PDF report for a date
 */
const generatePDFReport = async (req, res) => {
    try {
        const { date } = req.query;

        if (!date) {
            return res.status(400).json({
                success: false,
                message: 'Date is required for PDF report.'
            });
        }

        const queryDate = new Date(date);
        queryDate.setHours(0, 0, 0, 0);
        const nextDay = new Date(queryDate);
        nextDay.setDate(nextDay.getDate() + 1);

        const bookings = await Booking.find({
            date: { $gte: queryDate, $lt: nextDay }
        }).sort({ departmentCode: 1, employeeName: 1 });

        // Get aggregated data
        const mealCounts = await Booking.aggregate([
            { $match: { date: { $gte: queryDate, $lt: nextDay } } },
            {
                $group: {
                    _id: null,
                    breakfastCount: { $sum: { $cond: ['$breakfast', 1, 0] } },
                    lunchCount: { $sum: { $cond: ['$lunch', 1, 0] } },
                    totalBookings: { $sum: 1 }
                }
            }
        ]);

        const deptBreakdown = await Booking.aggregate([
            { $match: { date: { $gte: queryDate, $lt: nextDay } } },
            {
                $group: {
                    _id: '$departmentCode',
                    breakfastCount: { $sum: { $cond: ['$breakfast', 1, 0] } },
                    lunchCount: { $sum: { $cond: ['$lunch', 1, 0] } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Create PDF
        const doc = new PDFDocument({ margin: 50 });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=meal-report-${date}.pdf`);

        doc.pipe(res);

        // Title
        doc.fontSize(20).text('Meal Booking Report', { align: 'center' });
        doc.fontSize(14).text(`Date: ${queryDate.toDateString()}`, { align: 'center' });
        doc.moveDown(2);

        // Summary Line
        const counts = mealCounts[0] || { breakfastCount: 0, lunchCount: 0, totalBookings: 0 };
        doc.fontSize(12).font('Helvetica-Bold');
        doc.text(`Total Breakfast: ${counts.breakfastCount}   |   Total Lunch: ${counts.lunchCount}`, { align: 'center' });
        doc.moveDown(2);

        // Booking details table
        // doc.fontSize(16).text('Booking Details', { underline: true });
        // doc.moveDown(1);

        // Table Configuration
        const startX = 50;
        let currentY = doc.y;
        const rowHeight = 30;
        const colWidths = {
            sno: 40,
            name: 130,
            psNumber: 70,
            dept: 70,
            meals: 100,
            sign: 80
        };

        // Helper to draw a row line
        const drawLine = (y) => {
            doc.strokeColor('#aaaaaa')
                .lineWidth(1)
                .moveTo(startX, y)
                .lineTo(startX + 490, y)
                .stroke();
        };

        // Helper to draw vertical lines
        const drawVerticalLines = (y, height) => {
            let x = startX;
            // Left border
            doc.moveTo(x, y).lineTo(x, y + height).stroke();

            // Col dividers
            x += colWidths.sno;
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
            x += colWidths.name;
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
            x += colWidths.psNumber;
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
            x += colWidths.dept;
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
            x += colWidths.meals;
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
            x += colWidths.sign; // Right border
            doc.moveTo(x, y).lineTo(x, y + height).stroke();
        };

        // Headers
        doc.fontSize(10).font('Helvetica-Bold');

        // Draw Header Background
        doc.fillColor('#f0f0f0').rect(startX, currentY, 490, rowHeight).fill();
        doc.fillColor('black'); // Reset text color

        // Draw Header Text
        let xOffset = startX + 5;
        const yOffset = currentY + 10;

        doc.text('S.No', xOffset, yOffset, { width: colWidths.sno, align: 'left' });
        xOffset += colWidths.sno;
        doc.text('Employee Name', xOffset, yOffset, { width: colWidths.name, align: 'left' });
        xOffset += colWidths.name;
        doc.text('PS No', xOffset, yOffset, { width: colWidths.psNumber, align: 'left' });
        xOffset += colWidths.psNumber;
        doc.text('Dept', xOffset, yOffset, { width: colWidths.dept, align: 'left' });
        xOffset += colWidths.dept;
        doc.text('Meals', xOffset, yOffset, { width: colWidths.meals, align: 'left' });
        xOffset += colWidths.meals;
        doc.text('Sign', xOffset, yOffset, { width: colWidths.sign, align: 'left' });

        // Draw Header Border
        drawLine(currentY);
        drawLine(currentY + rowHeight);
        drawVerticalLines(currentY, rowHeight);

        currentY += rowHeight;

        // Rows
        doc.font('Helvetica').fontSize(9);

        bookings.forEach((booking, index) => {
            // Check for page break
            if (currentY + rowHeight > doc.page.height - 50) {
                doc.addPage();
                currentY = 50;
                drawLine(currentY); // Top line of new page
            }

            const meals = [];
            if (booking.breakfast) meals.push('BF');
            if (booking.lunch) meals.push('LN');

            xOffset = startX + 5;
            const rowYOffset = currentY + 10;

            doc.text(`${index + 1}`, xOffset, rowYOffset, { width: colWidths.sno });
            xOffset += colWidths.sno;
            doc.text(booking.employeeName, xOffset, rowYOffset, { width: colWidths.name, ellipsis: true });
            xOffset += colWidths.name;
            doc.text(booking.psNumber, xOffset, rowYOffset, { width: colWidths.psNumber });
            xOffset += colWidths.psNumber;
            doc.text(booking.departmentCode, xOffset, rowYOffset, { width: colWidths.dept });
            xOffset += colWidths.dept;
            doc.text(meals.join(' + '), xOffset, rowYOffset, { width: colWidths.meals });

            // Draw Row Lines
            drawLine(currentY + rowHeight);
            drawVerticalLines(currentY, rowHeight);

            currentY += rowHeight;
        });

        doc.end();
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while generating PDF.',
            error: error.message
        });
    }
};

module.exports = {
    login,
    register,
    getBookings,
    getMealCounts,
    getDepartmentBreakdown,
    generatePDFReport
};
