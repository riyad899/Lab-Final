import { useEffect, useState } from 'react';
import { useCallback, useEffect, useState } from 'react';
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
const ONE_HOUR_MS = 60 * 60 * 1000;

function formatDateTime(iso) {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatTimeUntil(iso, nowMs) {
  const diffMs = new Date(iso).getTime() - nowMs;
  if (diffMs <= 0) return 'Already started';
  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${mins}m`;
  return `In ${mins}m`;
}

export default function Classes() {
  const { user, accessToken } = useAuth();

  const [classes, setClasses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const fetchClassesAndBookings = useCallback(async () => {
    const classesRes = await apiRequest('/classes');
    const bookingsRes = accessToken
      ? await apiRequest('/bookings/my', { token: accessToken })
      : { data: [] };
    return {
      classes: classesRes.data || [],
      bookings: bookingsRes.data || [],
    };
  }, [accessToken]);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchClassesAndBookings();
      setClasses(data.classes);
      setBookings(data.bookings);
      setNowMs(Date.now());
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [fetchClassesAndBookings]);

  useEffect(() => {
    let active = true;
    fetchClassesAndBookings()
      .then((data) => {
        if (!active) return;
        setClasses(data.classes);
        setBookings(data.bookings);
        setNowMs(Date.now());
      })
      .catch((err) => {
        if (!active) return;
        setFeedback({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchClassesAndBookings]);

  const activeBookedClassIds = new Set(
    bookings
      .filter((b) => b.status === 'booked' && b.class?._id)
      .map((b) => b.class._id)
  );

  async function handleBook(classId) {
    if (!accessToken) {
      setFeedback({ type: 'error', text: 'Please sign in first to book a class.' });
      return;
    }

    setFeedback({ type: '', text: '' });
    setBusyId(classId);
    try {
      const res = await apiRequest('/bookings', {
        method: 'POST',
        body: { classId },
        token: accessToken,
      });
      setFeedback({ type: 'success', text: res.message || 'Class booked successfully!' });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setBusyId('');
    }
  }

  async function handleCancel(bookingId) {
    setFeedback({ type: '', text: '' });
    setBusyId(bookingId);
    try {
      await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: 'PATCH',
        token: accessToken,
      });
      setFeedback({
        type: 'success',
        text: 'Booking cancelled. The seat is now free again for other members.',
      });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setBusyId('');
    }
  }

  const filteredBookings = bookings.filter((b) =>
    statusFilter === 'all' ? true : b.status === statusFilter
  );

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
          <h1 className="section-title">Fitness Classes &amp; Bookings</h1>
          <p className="section-subtitle" style={{ marginBottom: 0 }}>
            Browse upcoming classes, book seats with an active membership, or cancel more than 1 hour before start.
          </p>
        </div>
        <button type="button" onClick={loadData} className="btn btn-outline btn-sm">
          Refresh
        </button>
      </div>

      <div className="rules-bar">
        <span className="rule-chip">Membership must cover class date</span>
        <span className="rule-chip">Max 2 classes per day</span>
        <span className="rule-chip">No duplicate or full-class bookings</span>
        <span className="rule-chip">Cancel &gt; 1 hour before start</span>
      </div>

      {!user && (
        <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <h3>Sign in to book or manage your classes</h3>
            <p>
              Seeded test users: <strong>bob@example.com</strong> / <strong>charlie@example.com</strong> (active),{' '}
              <strong>diana@example.com</strong> (expired), <strong>ethan@example.com</strong> (no plan) — password{' '}
              <code>123456</code>.
            </p>
          </div>
          <Link to="/login" className="btn btn-primary btn-sm">
            Sign In
          </Link>
        </div>
      )}

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      <h2 className="section-title" style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>
        Available Classes ({classes.length})
      </h2>

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading classes...</p>
      ) : (
        <div className="classes-grid">
          {classes.map((c) => {
            const isBooked = activeBookedClassIds.has(c._id);
            const isFull = c.availableSeats <= 0;
            const fillPct = c.capacity > 0 ? Math.min(100, Math.round((c.bookedCount / c.capacity) * 100)) : 0;

            return (
              <div key={c._id} className="class-card">
                <div>
                  <div className="class-card-top">
                    <div>
                      <h3>{c.title}</h3>
                      <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>{c.trainer}</p>
                    </div>
                    {isBooked ? (
                      <span className="status-pill booked">Booked</span>
                    ) : isFull ? (
                      <span className="status-pill full">Full</span>
                    ) : (
                      <span className="status-pill open">{c.availableSeats} left</span>
                    )}
                  </div>

                  <div className="class-meta" style={{ marginTop: '0.9rem' }}>
                    <span>
                      <strong>When:</strong> {formatDateTime(c.start_at)} ({formatTimeUntil(c.start_at, nowMs)})
                    </span>
                    <span>
                      <strong>Capacity:</strong> {c.bookedCount} / {c.capacity} booked
                    </span>
                  </div>

                  <div className="seat-bar-track">
                    <div
                      className={`seat-bar-fill ${isFull ? 'full' : ''}`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${isBooked ? 'btn-outline' : 'btn-primary'}`}
                  disabled={busyId === c._id || isBooked}
                  onClick={() => handleBook(c._id)}
                >
                  {busyId === c._id
                    ? 'Booking...'
                    : isBooked
                      ? 'Already Booked'
                      : isFull
                        ? 'Class Full (Test Reject)'
                        : 'Book Class'}
                </button>
              </div>
            );
          })}

          {classes.length === 0 && (
            <div className="card">
              <p>No classes found. Run the seed script on the server to populate sample classes.</p>
            </div>
          )}
        </div>
      )}

      {user && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <h2 className="section-title" style={{ fontSize: '1.3rem', marginBottom: 0 }}>
              My Bookings ({bookings.length})
            </h2>

            <div className="filter-tabs" style={{ marginBottom: 0 }}>
              {['all', 'booked', 'cancelled'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`btn btn-sm ${statusFilter === tab ? 'btn-primary' : 'btn-outline'}`}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="users-table-wrap">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Trainer</th>
                  <th>Start Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => {
                  const startMs = b.class?.start_at ? new Date(b.class.start_at).getTime() : 0;
                  const withinOneHour = startMs - nowMs <= ONE_HOUR_MS;

                  return (
                    <tr key={b._id}>
                      <td><strong>{b.class?.title || 'Unknown class'}</strong></td>
                      <td>{b.class?.trainer || '-'}</td>
                      <td>
                        {b.class?.start_at ? (
                          <>
                            {formatDateTime(b.class.start_at)}{' '}
                            <span style={{ color: 'var(--muted)', fontSize: '0.82rem' }}>
                              ({formatTimeUntil(b.class.start_at, nowMs)})
                            </span>
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>
                        <span className={`status-pill ${b.status === 'booked' ? 'booked' : 'cancelled'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        {b.status === 'booked' ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-outline"
                            disabled={busyId === b._id}
                            onClick={() => handleCancel(b._id)}
                          >
                            {busyId === b._id
                              ? 'Cancelling...'
                              : withinOneHour
                                ? 'Cancel (<= 1h cutoff)'
                                : 'Cancel Booking'}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>Seat released</span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--muted)' }}>
                      No bookings found for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
