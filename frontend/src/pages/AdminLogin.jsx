import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../api/axios';

const AdminLogin = () => {
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();
    const { register, handleSubmit, formState: { errors } } = useForm();

    const onSubmit = async (data) => {
        setIsLoading(true);
        setError('');

        try {
            const response = await api.post('/admin/login', data);

            const { token, admin } = response.data;
            localStorage.setItem('adminToken', token);
            localStorage.setItem('adminUser', JSON.stringify(admin));

            navigate('/admin/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="login-container page-transition">
            <div className="card login-card">
                <div className="icon-wrapper">🔐</div>
                <h2>Admin Portal</h2>
                <p className="subtitle">Please login to continue</p>

                <form onSubmit={handleSubmit(onSubmit)}>
                    <div className="input-group">
                        <label>Username</label>
                        <input
                            type="text"
                            {...register('username', { required: 'Username is required' })}
                            className={errors.username ? 'error-input' : ''}
                            placeholder="e.g. admin"
                        />
                        {errors.username && <span className="error-msg">{errors.username.message}</span>}
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            {...register('password', { required: 'Password is required' })}
                            className={errors.password ? 'error-input' : ''}
                            placeholder="••••••••"
                        />
                        {errors.password && <span className="error-msg">{errors.password.message}</span>}
                    </div>

                    {error && <div className="error-banner">{error}</div>}

                    <button
                        type="submit"
                        className="btn btn-primary full-width"
                        disabled={isLoading}
                    >
                        {isLoading ? 'Logging in...' : 'Login'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminLogin;
