const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    employeeName: {
        type: String,
        required: [true, 'Employee name is required'],
        trim: true
    },
    psNumber: {
        type: String,
        required: [true, 'PS Number is required'],
        trim: true
    },
    departmentCode: {
        type: String,
        required: [true, 'Department code is required'],
        trim: true
    },
    date: {
        type: Date,
        required: [true, 'Booking date is required'],
        index: true
    },
    breakfast: {
        type: Boolean,
        default: false
    },
    lunch: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

// Compound unique index to prevent duplicate bookings
bookingSchema.index({ psNumber: 1, date: 1 }, { unique: true });

// Virtual to check if at least one meal is selected
bookingSchema.pre('save', function (next) {
    if (!this.breakfast && !this.lunch) {
        next(new Error('At least one meal (breakfast or lunch) must be selected'));
    }
    next();
});

module.exports = mongoose.model('Booking', bookingSchema);
