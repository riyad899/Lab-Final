import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [health, setHealth] = useState({ status: 'checking...', ok: false });
  const [users, setUsers] = useState([]);

  useEffect(() => {
    const resetToken = searchParams.get('resetToken');
    if (resetToken) {
      navigate(`/reset-password?resetToken=${encodeURIComponent(resetToken)}`, { replace: true });
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    apiRequest('/health')
      .then((res) => setHealth({ status: res.status || 'ok', ok: true }))
      .catch(() => setHealth({ status: 'offline', ok: false }));

    apiRequest('/users')
      .then((res) => setUsers(res.data || []))
      .catch(() => {});
  }, []);

  return (
    <>
      <section className="hero-banner">
        <div className="container hero-grid">
          <div>
            <span className="badge">React + Express + MongoDB Atlas</span>
            <h1 className="hero-title">Secure Auth &amp; User Management Starter</h1>
            <p className="hero-subtitle">
              Connected to the Node &amp; Express API on port 3001 with 10-minute JWT access tokens,
              7-day refresh tokens, bcrypt password hashing, and 30-second SMTP password resets.
            </p>
            <div className="hero-actions">
              <Link to="/classes" className="btn btn-primary">
                Browse &amp; Book Classes
              </Link>
              {user ? (
                <Link to="/dashboard" className="btn btn-outline">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-outline">
                    Sign In
                  </Link>
                  <Link to="/register" className="btn btn-outline">
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-card">
            <h3>Live System Status</h3>
            <div className="status-row">
              <span>Backend API</span>
              <span className={health.ok ? 'status-ok' : 'status-err'}>
                {health.ok ? 'Connected (200 OK)' : health.status}
              </span>
            </div>
            <div className="status-row">
              <span>Database Users</span>
              <span>{users.length} seeded / active</span>
            </div>
            <div className="status-row">
              <span>Access Token TTL</span>
              <span>10 minutes</span>
            </div>
            <div className="status-row">
              <span>Reset Token TTL</span>
              <span>30 seconds</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className="section-title">Core Capabilities</h2>
          <p className="section-subtitle">Everything wired between the React frontend and Express backend.</p>

          <div className="cards-grid">
            <div className="card">
              <h3>JWT Authentication</h3>
              <p>Access tokens expire in 10 minutes and refresh tokens stay valid for 7 days via HTTP-only cookies.</p>
            </div>
            <div className="card">
              <h3>Bcrypt Security</h3>
              <p>All user passwords and seeded accounts are hashed using bcrypt before storing in MongoDB Atlas.</p>
            </div>
            <div className="card">
              <h3>30s Email Reset</h3>
              <p>Forgot-password emails are sent via Gmail SMTP with a strict 30-second expiration window.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <h2 className="section-title">Registered Users ({users.length})</h2>
          <p className="section-subtitle">Live records fetched from MongoDB via GET /api/v1/users.</p>

          <div className="users-table-wrap">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`role-badge ${u.role === 'admin' ? 'admin' : ''}`}>{u.role}</span>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={3} style={{ color: '#94a3b8' }}>
                      No users loaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
