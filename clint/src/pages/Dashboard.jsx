import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, authLoading, refreshAccessToken, logout } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');

  if (authLoading) {
    return (
      <div className="container section">
        <p>Loading profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container section">
        <div className="card" style={{ maxWidth: 480 }}>
          <h2>Authentication required</h2>
          <p style={{ margin: '0.5rem 0 1rem' }}>Please sign in to view your dashboard.</p>
          <Link to="/login" className="btn btn-primary btn-sm">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  async function handleRefresh() {
    try {
      await refreshAccessToken();
      setMessage('Access token refreshed (valid for 10 minutes).');
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="container section">
      <h1 className="section-title">User Dashboard</h1>
      <p className="section-subtitle">Authenticated via JWT access token.</p>

      {message && <div className="alert alert-success">{message}</div>}

      <div className="card" style={{ maxWidth: 540 }}>
        <div className="status-row">
          <span>Name</span>
          <strong>{user.name}</strong>
        </div>
        <div className="status-row">
          <span>Email</span>
          <strong>{user.email}</strong>
        </div>
        <div className="status-row">
          <span>Role</span>
          <span className={`role-badge ${user.role === 'admin' ? 'admin' : ''}`}>{user.role}</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '1.25rem' }}>
          <Link to="/plans" className="btn btn-primary btn-sm">
            Membership Plans
          </Link>
          <Link to="/classes" className="btn btn-outline btn-sm">
            Fitness Classes
          </Link>
          {user.role === 'admin' && (
            <Link to="/admin/manage" className="btn btn-outline btn-sm">
              Manage Plans &amp; Classes
            </Link>
          )}
          <Link to="/classes" className="btn btn-primary btn-sm">
            Classes &amp; My Bookings
          </Link>
          <button type="button" onClick={handleRefresh} className="btn btn-outline btn-sm">
            Refresh Token (10m)
          </button>
          <button type="button" onClick={handleLogout} className="btn btn-outline btn-sm">
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
