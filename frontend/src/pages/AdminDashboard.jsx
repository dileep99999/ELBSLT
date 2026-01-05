import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import api from '../api/axios';

const AdminDashboard = () => {
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [stats, setStats] = useState({ totalBreakfast: 0, totalLunch: 0, totalBookings: 0 });
    const [deptStats, setDeptStats] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);

    const navigate = useNavigate();
    const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');

    useEffect(() => {
        fetchData();
    }, [selectedDate]);

    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Get Meal Counts
            const statsRes = await api.get(`/admin/meal-counts?date=${selectedDate}`);
            setStats(statsRes.data.data.totals);

            // 2. Get Department Breakdown
            const deptRes = await api.get(`/admin/department-breakdown?date=${selectedDate}`);
            setDeptStats(deptRes.data.data);

            // 3. Get Booking List
            const bookingsRes = await api.get(`/admin/bookings?date=${selectedDate}`);
            setBookings(bookingsRes.data.data);

        } catch (error) {
            if (error.response?.status === 401) {
                handleLogout();
            }
            console.error("Failed to fetch dashboard data", error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        navigate('/admin/login');
    };

    const handleDownloadPDF = async () => {
        try {
            const response = await api.get(`/admin/report/pdf?date=${selectedDate}`, {
                responseType: 'blob'
            });

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `meal-report-${selectedDate}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            alert('Failed to download report');
        }
    };

    return (
        <div className="dashboard-container page-transition">
            {/* Navbar */}
            <nav className="dashboard-nav">
                <div className="nav-brand">📊 Admin Dashboard</div>
                <div className="nav-user">
                    <span>{adminUser.username}</span>
                    <button onClick={handleLogout} className="btn-logout">Logout</button>
                </div>
            </nav>

            <div className="container dashboard-content">
                {/* Controls */}
                <div className="controls-bar">
                    <div className="date-picker-wrapper">
                        <label>Analysis Date:</label>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                        />
                    </div>
                    <button onClick={handleDownloadPDF} className="btn btn-primary">
                        📥 Export Daily Report (PDF)
                    </button>
                </div>

                {/* Stats Cards */}
                <div className="stats-grid">
                    <div className="card stat-card">
                        <h3>Total Bookings</h3>
                        <div className="stat-value">{stats.totalBookings}</div>
                    </div>
                    <div className="card stat-card breakfast">
                        <h3>Breakfast Count</h3>
                        <div className="stat-value">{stats.totalBreakfast}</div>
                        <div className="stat-icon">☕</div>
                    </div>
                    <div className="card stat-card lunch">
                        <h3>Lunch Count</h3>
                        <div className="stat-value">{stats.totalLunch}</div>
                        <div className="stat-icon">🍛</div>
                    </div>
                </div>

                <div className="dashboard-split">
                    {/* Department Breakdown */}
                    <div className="card dept-section">
                        <h3>Department Breakdown</h3>
                        {deptStats.length === 0 ? (
                            <p className="empty-state">No data available</p>
                        ) : (
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Dept Code</th>
                                        <th>Breakfast</th>
                                        <th>Lunch</th>
                                        <th>Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deptStats.map(dept => (
                                        <tr key={dept._id}>
                                            <td className="font-medium">{dept._id}</td>
                                            <td>{dept.breakfastCount}</td>
                                            <td>{dept.lunchCount}</td>
                                            <td>{dept.totalBookings}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>

                    {/* Recent Bookings List */}
                    <div className="card bookings-section">
                        <h3>Bookings List ({bookings.length})</h3>
                        {bookings.length === 0 ? (
                            <p className="empty-state">No bookings for this date</p>
                        ) : (
                            <div className="table-wrapper">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>PS No</th>
                                            <th>Dept</th>
                                            <th>Meals</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {bookings.map(booking => (
                                            <tr key={booking._id}>
                                                <td>{booking.employeeName}</td>
                                                <td className="mono">{booking.psNumber}</td>
                                                <td>{booking.departmentCode}</td>
                                                <td className="meals-badges">
                                                    {booking.breakfast && <span className="badge badge-bf">BF</span>}
                                                    {booking.lunch && <span className="badge badge-ln">LN</span>}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
