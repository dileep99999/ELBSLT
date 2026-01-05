const Booking = require('../models/Booking');
const { checkCutoff, isValidBookingDate, normalizeDate } = require('../utils/dateUtils');

/**
 * Create a new booking (public endpoint)
 */
const createBooking = async (req, res) => {
    try {
        const { employeeName, psNumber, departmentCode, dates, breakfast, lunch } = req.body;



        // Validate at least one meal selected
        if (!breakfast && !lunch) {
            return res.status(400).json({
                success: false,
                message: 'At least one meal (breakfast or lunch) must be selected.'
            });
        }

        // Handle single date or multiple dates
        const bookingDates = Array.isArray(dates) ? dates : [dates];
        const createdBookings = [];
        const errors = [];

        for (const date of bookingDates) {
            const normalizedDate = normalizeDate(date);

            // Validate each date
            if (!isValidBookingDate(normalizedDate)) {
                errors.push(`${date} is not a valid future working day.`);
                continue;
            }

            // Check cutoff specific to this date
            const cutoffCheck = checkCutoff(normalizedDate);
            if (!cutoffCheck.allowed) {
                errors.push(cutoffCheck.message);
                continue;
            }

            try {
                const booking = await Booking.create({
                    employeeName,
                    psNumber,
                    departmentCode,
                    date: normalizedDate,
                    breakfast,
                    lunch
                });
                createdBookings.push(booking);
            } catch (error) {
                if (error.code === 11000) {
                    errors.push(`Booking already exists for ${date}.`);
                } else {
                    errors.push(`Error booking ${date}: ${error.message}`);
                }
            }
        }

        if (createdBookings.length === 0) {
            return res.status(400).json({
                success: false,
                message: errors.length > 0 ? errors.join(' ') : 'No bookings were created.',
                errors
            });
        }

        res.status(201).json({
            success: true,
            message: `Successfully created ${createdBookings.length} booking(s).`,
            data: createdBookings,
            errors: errors.length > 0 ? errors : undefined
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while creating booking.',
            error: error.message
        });
    }
};

/**
 * Modify an existing booking
 */
const modifyBooking = async (req, res) => {
    try {
        let { psNumber, date, breakfast, lunch } = req.body;
        psNumber = psNumber ? psNumber.trim() : psNumber;

        const normalizedDate = normalizeDate(date);

        // Check cutoff specific to this date
        const cutoffCheck = checkCutoff(normalizedDate);
        if (!cutoffCheck.allowed) {
            return res.status(400).json({
                success: false,
                message: cutoffCheck.message
            });
        }

        if (!isValidBookingDate(normalizedDate)) {
            return res.status(400).json({
                success: false,
                message: 'Cannot modify bookings for past or non-working days.'
            });
        }

        if (!breakfast && !lunch) {
            return res.status(400).json({
                success: false,
                message: 'At least one meal must be selected.'
            });
        }

        const booking = await Booking.findOneAndUpdate(
            { psNumber, date: normalizedDate },
            { breakfast, lunch },
            { new: true }
        );

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found for the specified date.'
            });
        }

        res.json({
            success: true,
            message: 'Booking modified successfully.',
            data: booking
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Server error while modifying booking.',
            error: error.message
        });
    }
};

/**
 * Get booking status for a specific date (for pre-fill check)
 */
const getBookingStatus = async (req, res) => {
    try {
        let { psNumber, date } = req.query;

        if (!psNumber || !date) {
            return res.status(400).json({
                success: false,
                message: 'PS Number and Date are required.'
            });
        }

        psNumber = psNumber.trim();
        const normalizedDate = normalizeDate(date);

        console.log(`Checking status for PS: "${psNumber}", Date: ${normalizedDate}`);

        const booking = await Booking.findOne({ psNumber, date: normalizedDate });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'No booking found for this date.'
            });
        }

        res.json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.error('Error in getBookingStatus:', error);
        res.status(500).json({
            success: false,
            message: 'Server error while checking status.',
            error: error.message
        });
    }
};

/**
 * Get bookings by PS number
 */
const getBookingsByPsNumber = async (req, res) => {
    try {
        const { psNumber } = req.params;

        const bookings = await Booking.find({
            psNumber,
            date: { $gte: new Date() }
        }).sort({ date: 1 });

        res.json({
            success: true,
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

module.exports = {
    createBooking,
    modifyBooking,
    getBookingsByPsNumber,
    getBookingStatus
};
