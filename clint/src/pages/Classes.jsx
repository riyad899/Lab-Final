import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function Classes() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/classes')
      .then((res) => setClasses(res.data || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <h1 className="section-title">Fitness Classes</h1>
          <p className="section-subtitle">Upcoming gym sessions with trainer details and spot availability.</p>
        </div>
        {user?.role === 'admin' && (
          <Link to="/admin/manage" className="btn btn-outline btn-sm">
            Manage Plans &amp; Classes
          </Link>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading classes...</p>
      ) : classes.length === 0 ? (
        <div className="card">
          <h3>No classes scheduled</h3>
          <p>Check back soon or ask an admin to create upcoming fitness classes.</p>
        </div>
      ) : (
        <div className="cards-grid">
          {classes.map((item) => {
            const confirmed = item.confirmed_bookings ?? 0;
            const spotsLeft = Math.max(0, item.capacity - confirmed);
            return (
              <div className="card" key={item._id}>
                <span className="badge" style={{ marginBottom: '0.65rem' }}>
                  Trainer: {item.trainer}
                </span>
                <h3>{item.title}</h3>
                <div className="status-row" style={{ marginTop: '0.75rem' }}>
                  <span>Starts</span>
                  <span>{new Date(item.start_at).toLocaleString()}</span>
                </div>
                <div className="status-row">
                  <span>Capacity</span>
                  <span>
                    {confirmed} / {item.capacity} booked
                  </span>
                </div>
                <div className="status-row">
                  <span>Spots Left</span>
                  <span className={spotsLeft > 0 ? 'status-ok' : 'status-err'}>{spotsLeft}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
