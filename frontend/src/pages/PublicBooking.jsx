import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { addDays, isWeekend, format, nextMonday, nextFriday, eachDayOfInterval } from 'date-fns';
import api from '../api/axios';

const BookingForm = () => {
    const [actionType, setActionType] = useState('book'); // 'book' or 'modify'
    const [bookingType, setBookingType] = useState('single'); // 'single' or 'multi'
    const [selectedDates, setSelectedDates] = useState([]);
    const [submitStatus, setSubmitStatus] = useState(null); // 'idle', 'loading', 'success', 'error'
    const [errorMessage, setErrorMessage] = useState('');
    const [errorList, setErrorList] = useState([]); // For detailed errors
    const [statusMsg, setStatusMsg] = useState(null); // { type: 'success' | 'error', text: '' }

    const { register, handleSubmit, formState: { errors }, reset, watch, setValue, getValues, clearErrors } = useForm();

    // Watch meal selection to validate at least one is picked
    const breakfast = watch('breakfast');
    const lunch = watch('lunch');
    const mealError = !breakfast && !lunch;

    // Helper: Get next N working days starting from tomorrow
    const getNextWorkingDays = (count = 5) => {
        const days = [];
        let current = addDays(new Date(), 1); // Start from tomorrow
        while (days.length < count) {
            if (!isWeekend(current)) {
                days.push(current);
            }
            current = addDays(current, 1);
        }
        return days;
    };

    const nextWorkingDay = getNextWorkingDays(1)[0];
    const availableDays = getNextWorkingDays(10); // Show next 10 working days

    useEffect(() => {
        if (bookingType === 'single') {
            setSelectedDates([nextWorkingDay]);
        } else {
            setSelectedDates([]); // User must select from grid
        }
    }, [bookingType]);

    // Reset date selection and status when switching actions
    useEffect(() => {
        clearErrors(); // Clear form validation errors
        setErrorMessage('');
        setErrorList([]);
        setStatusMsg(null);

        if (actionType === 'modify') {
            setBookingType('single');
            setSelectedDates([nextWorkingDay]);
        }
    }, [actionType]);

    const toggleDate = (date) => {
        const dateStr = date.toISOString();
        const exists = selectedDates.find(d => d.toISOString() === dateStr);

        if (actionType === 'modify') {
            // Single select for modify
            setSelectedDates([date]);
            setStatusMsg(null); // Reset status check on date change
            return;
        }

        if (exists) {
            setSelectedDates(selectedDates.filter(d => d.toISOString() !== dateStr));
        } else {
            setSelectedDates([...selectedDates, date].sort((a, b) => a - b));
        }
    };

    const checkStatus = async () => {
        const psNumber = getValues('psNumber');
        const date = selectedDates[0] ? format(selectedDates[0], 'yyyy-MM-dd') : null;

        setStatusMsg(null); // Clear previous status message

        if (!psNumber) {
            setStatusMsg({ type: 'error', text: 'Please enter PS Number first.' });
            return;
        }

        try {
            setSubmitStatus('loading');
            const res = await api.get('/bookings/status', { params: { psNumber, date } });
            setSubmitStatus('idle');

            const booking = res.data.data;
            setStatusMsg({
                type: 'success',
                text: `Found: ${booking.breakfast ? 'Breakfast' : ''} ${booking.lunch ? 'Lunch' : ''}`
            });

            // Pre-fill
            setValue('breakfast', booking.breakfast);
            setValue('lunch', booking.lunch);

        } catch (err) {
            setSubmitStatus('idle');
            if (err.response?.status === 404) {
                setStatusMsg({ type: 'error', text: 'No existing booking found for this date.' });
            } else {
                setStatusMsg({ type: 'error', text: 'Error checking status.' });
            }
        }
    };

    const onSubmit = async (data) => {
        if (bookingType === 'multi' && selectedDates.length === 0) {
            setErrorMessage('Please select at least one date.');
            return;
        }
        if (mealError) return;

        setSubmitStatus('loading');
        setErrorMessage('');
        setErrorList([]);
        setStatusMsg(null); // Clear status message on submit

        try {
            const commonPayload = {
                psNumber: data.psNumber,
                breakfast: data.breakfast || false,
                lunch: data.lunch || false
            };

            if (actionType === 'book') {
                const payload = {
                    ...commonPayload,
                    employeeName: data.employeeName,
                    departmentCode: data.departmentCode,
                    dates: selectedDates.map(d => format(d, 'yyyy-MM-dd')),
                };
                await api.post('/bookings', payload);
            } else {
                // Modification (Single date only for simplicity in v1)
                const payload = {
                    ...commonPayload,
                    date: format(selectedDates[0], 'yyyy-MM-dd'),
                };
                await api.put('/bookings', payload);
            }

            setSubmitStatus('success');
            reset({
                employeeName: data.employeeName, // Keep name/dept for convenience
                psNumber: data.psNumber,
                departmentCode: data.departmentCode
            });
            setSelectedDates(bookingType === 'single' ? [nextWorkingDay] : []);
        } catch (err) {
            setSubmitStatus('error');
            const msg = err.response?.data?.message || 'Failed to submit. Check your inputs.';
            setErrorMessage(msg);

            // Handle specific error list if available
            if (err.response?.data?.errors && Array.isArray(err.response.data.errors)) {
                setErrorList(err.response.data.errors);
            }
        }
    };

    if (submitStatus === 'success') {
        return (
            <div className="card success-card page-transition">
                <div className="success-icon">🎉</div>
                <h2>{actionType === 'book' ? 'Booking Confirmed!' : 'Booking Updated!'}</h2>
                <p>Your meal request has been successfully {actionType === 'book' ? 'recorded' : 'updated'}.</p>
                <div className="action-buttons">
                    <button className="btn btn-primary" onClick={() => setSubmitStatus('idle')}>
                        {actionType === 'book' ? 'Book Another' : 'Modify Another'}
                    </button>
                    <button className="btn btn-secondary" onClick={() => {
                        setActionType(actionType === 'book' ? 'modify' : 'book');
                        setSubmitStatus('idle');
                    }}>
                        Switch to {actionType === 'book' ? 'Modify' : 'New Booking'}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="booking-container page-transition">
            <div className="header-section">
                <h1>🍽️ Employee Meal Booking</h1>
                <p>Secure your breakfast & lunch for upcoming days.</p>
            </div>

            <div className="card booking-card">
                {/* Action Type Toggle */}
                <div className="action-tabs">
                    <button
                        className={`tab-btn ${actionType === 'book' ? 'active' : ''}`}
                        onClick={() => setActionType('book')}
                    >
                        New Booking
                    </button>
                    <button
                        className={`tab-btn ${actionType === 'modify' ? 'active' : ''}`}
                        onClick={() => setActionType('modify')}
                    >
                        Modify Existing
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)}>
                    {/* Personal Details */}
                    <div className="form-section">
                        <h3>Personal Details</h3>
                        <div className="input-group">
                            {actionType === 'book' && (
                                <>
                                    <label>Full Name</label>
                                    <input
                                        {...register('employeeName', { required: actionType === 'book' ? 'Name is required' : false })}
                                        placeholder="e.g. John Doe"
                                        className={errors.employeeName ? 'error-input' : ''}
                                    />
                                    {errors.employeeName && <span className="error-msg">{errors.employeeName.message}</span>}
                                </>
                            )}
                        </div>

                        <div className="row">
                            <div className="input-group">
                                <label>PS Number</label>
                                <input
                                    {...register('psNumber', { required: 'PS Number is required' })}
                                    placeholder="e.g. 12345"
                                    className={errors.psNumber ? 'error-input' : ''}
                                />
                                {errors.psNumber && <span className="error-msg">{errors.psNumber.message}</span>}
                            </div>
                            {actionType === 'book' && (
                                <div className="input-group">
                                    <label>Department Code</label>
                                    <input
                                        {...register('departmentCode', { required: actionType === 'book' ? 'Dept Code is required' : false })}
                                        placeholder="e.g. IT-01"
                                        className={errors.departmentCode ? 'error-input' : ''}
                                    />
                                    {errors.departmentCode && <span className="error-msg">{errors.departmentCode.message}</span>}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Booking Type Toggle - Only show for 'book' mode, 'modify' forces single */}
                    <div className="form-section">
                        <h3>{actionType === 'book' ? 'Booking Period' : 'Select Date to Modify'}</h3>

                        {actionType === 'book' && (
                            <div className="toggle-container">
                                <button
                                    type="button"
                                    className={`toggle-btn ${bookingType === 'single' ? 'active' : ''}`}
                                    onClick={() => setBookingType('single')}
                                >
                                    Single Date
                                </button>
                                <button
                                    type="button"
                                    className={`toggle-btn ${bookingType === 'multi' ? 'active' : ''}`}
                                    onClick={() => setBookingType('multi')}
                                >
                                    Select Multiple Days
                                </button>
                            </div>
                        )}

                        {actionType === 'modify' && (
                            <div className="single-date-display">
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Select Date</label>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
                                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                                        <input
                                            type="date"
                                            className="date-input"
                                            min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                                            value={selectedDates[0] ? format(selectedDates[0], 'yyyy-MM-dd') : ''}
                                            onChange={(e) => {
                                                if (e.target.value) {
                                                    // Parse manual date to avoid timezone issues
                                                    const [year, month, day] = e.target.value.split('-').map(Number);
                                                    const d = new Date(year, month - 1, day);
                                                    setSelectedDates([d]);
                                                    setStatusMsg(null);
                                                }
                                            }}
                                            style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ddd' }}
                                        />
                                        <button type="button" className="btn-secondary" onClick={checkStatus} style={{ padding: '8px 12px', fontSize: '0.9rem' }}>
                                            Check Status
                                        </button>
                                    </div>

                                    {statusMsg && (
                                        <div style={{
                                            padding: '8px 12px',
                                            backgroundColor: statusMsg.type === 'success' ? '#d4edda' : '#f8d7da',
                                            color: statusMsg.type === 'success' ? '#155724' : '#721c24',
                                            borderRadius: '4px',
                                            fontSize: '0.9rem',
                                            border: `1px solid ${statusMsg.type === 'success' ? '#c3e6cb' : '#f5c6cb'}`,
                                            width: '100%',
                                            textAlign: 'center'
                                        }}>
                                            {statusMsg.text}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {bookingType === 'single' && actionType === 'book' && (
                            <div className="single-date-display" style={{ marginTop: '1rem', textAlign: 'center' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Select Date (Mon-Fri)</label>
                                <input
                                    type="date"
                                    className="date-input"
                                    min={format(addDays(new Date(), 1), 'yyyy-MM-dd')}
                                    value={selectedDates[0] ? format(selectedDates[0], 'yyyy-MM-dd') : ''}
                                    onChange={(e) => {
                                        if (e.target.value) {
                                            const [year, month, day] = e.target.value.split('-').map(Number);
                                            const d = new Date(year, month - 1, day);
                                            // Validate directly here for immediate feedback
                                            if (isWeekend(d)) {
                                                setErrorMessage('Please select a working day (Mon-Fri).');
                                                // Still set it so they see what they picked, but the form submission or validity check will handle it?
                                                // Actually better to reject it or reset it? 
                                                // Let's set it but keep the error. User might correct it.
                                                setSelectedDates([d]);
                                            } else {
                                                setErrorMessage('');
                                                setSelectedDates([d]);
                                            }
                                        }
                                    }}
                                    style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ddd', maxWidth: '300px' }}
                                />
                            </div>
                        )}

                        {bookingType === 'multi' && actionType === 'book' && (
                            <div className="date-grid page-transition">
                                {availableDays.map(day => {
                                    const isSelected = selectedDates.find(d => d.toDateString() === day.toDateString());
                                    return (
                                        <div
                                            key={day.toISOString()}
                                            className={`date-chip ${isSelected ? 'selected' : ''}`}
                                            onClick={() => toggleDate(day)}
                                        >
                                            <span className="day-name">{format(day, 'EEE')}</span>
                                            <span className="day-num">{format(day, 'd MMM')}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Meal Selection */}
                    <div className="form-section">
                        <h3>{actionType === 'book' ? 'Select Meals' : 'Update Meal Preference'}</h3>
                        <div className="meal-options">
                            <label className={`meal-card ${breakfast ? 'active' : ''}`}>
                                <input type="checkbox" {...register('breakfast')} />
                                <span className="emoji">☕</span>
                                <span className="label">Breakfast</span>
                            </label>

                            <label className={`meal-card ${lunch ? 'active' : ''}`}>
                                <input type="checkbox" {...register('lunch')} />
                                <span className="emoji">🍛</span>
                                <span className="label">Lunch</span>
                            </label>
                        </div>
                        {mealError && <span className="error-msg center-text">Please select at least one meal.</span>}
                    </div>

                    {errorMessage && errorList.length === 0 && <div className="error-banner">{errorMessage}</div>}
                    {errorList.length > 0 && (
                        <div className="error-banner" style={{ textAlign: 'left' }}>
                            <ul style={{ margin: 0, paddingLeft: '20px' }}>
                                {errorList.map((err, idx) => <li key={idx}>{err}</li>)}
                            </ul>
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary full-width" disabled={submitStatus === 'loading'}>
                        {submitStatus === 'loading' ? 'Submitting...' : (actionType === 'book' ? 'Confirm Booking' : 'Update Booking')}
                    </button>

                    {actionType === 'modify' && (
                        <p className="helper-text center-text mt-2">
                            Note: This will overwrite your previous meal selection for this date.
                        </p>
                    )}
                </form>
            </div>
        </div>
    );
};

export default BookingForm;
