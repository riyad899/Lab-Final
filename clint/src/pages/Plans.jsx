import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

function formatUtcDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function getMembershipStatus(membership) {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = new Date(membership.start_date).getTime();
  const end = new Date(membership.end_date).getTime();

  if (todayUtc < start) return { label: 'Upcoming', className: 'upcoming' };
  if (todayUtc > end) return { label: 'Expired', className: 'expired' };
  return { label: 'Active', className: 'active' };
}

export default function Plans() {
  const { user, accessToken } = useAuth();
  const [plans, setPlans] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [activeMembership, setActiveMembership] = useState(null);
  const [loading, setLoading] = useState(true);
  const [buyingPlanId, setBuyingPlanId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchPlansAndMemberships = useCallback(async () => {
    const plansRes = await apiRequest('/plans');
    let myMemberships = [];
    let currentActive = null;

    if (accessToken && user) {
      const [myRes, activeRes] = await Promise.all([
        apiRequest('/memberships/me', { token: accessToken }),
        apiRequest('/memberships/me/active', { token: accessToken }),
      ]);
      myMemberships = myRes.data || [];
      currentActive = activeRes.data || null;
    }

    return {
      plans: plansRes.data || [],
      memberships: myMemberships,
      activeMembership: currentActive,
    };
  }, [accessToken, user]);

  useEffect(() => {
    let active = true;
    fetchPlansAndMemberships()
      .then((data) => {
        if (!active) return;
        setPlans(data.plans);
        setMemberships(data.memberships);
        setActiveMembership(data.activeMembership);
        setError('');
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchPlansAndMemberships]);

  async function reloadData() {
    const data = await fetchPlansAndMemberships();
    setPlans(data.plans);
    setMemberships(data.memberships);
    setActiveMembership(data.activeMembership);
  }

  async function handleBuyPlan(plan) {
    setError('');
    setSuccess('');
    setBuyingPlanId(plan._id);
    try {
      const res = await apiRequest('/memberships', {
        method: 'POST',
        token: accessToken,
        body: { planId: plan._id },
      });
      const purchased = res.data;
      setSuccess(
        `Purchased "${plan.name}". Coverage: ${formatUtcDate(purchased.start_date)} to ${formatUtcDate(purchased.end_date)}.`
      );
      await reloadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setBuyingPlanId('');
    }
  }

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <h1 className="section-title">Membership Plans</h1>
          <p className="section-subtitle">
            Choose a plan. If you already have an active membership, the new one starts the day after it ends.
          </p>
        </div>
        {user?.role === 'admin' && (
          <Link to="/admin/manage" className="btn btn-outline btn-sm">
            Manage Plans &amp; Classes
          </Link>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {user && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>Current Active Membership</h3>
          {activeMembership ? (
            <div style={{ marginTop: '0.6rem' }}>
              <div className="status-row">
                <span>Plan</span>
                <strong>{activeMembership.plan?.name || 'Membership'}</strong>
              </div>
              <div className="status-row">
                <span>Start Date</span>
                <span>{formatUtcDate(activeMembership.start_date)}</span>
              </div>
              <div className="status-row">
                <span>End Date</span>
                <span>{formatUtcDate(activeMembership.end_date)}</span>
              </div>
            </div>
          ) : (
            <p style={{ marginTop: '0.4rem' }}>
              You do not have an active membership for today. Buy any plan below to get started immediately.
            </p>
          )}
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--muted)' }}>Loading membership plans...</p>
      ) : plans.length === 0 ? (
        <div className="card">
          <h3>No plans available</h3>
          <p>An admin has not created any membership plans yet.</p>
        </div>
      ) : (
        <div className="cards-grid" style={{ marginBottom: '2.5rem' }}>
          {plans.map((plan) => (
            <div className="card plan-card" key={plan._id}>
              <div>
                <span className="plan-duration">{plan.duration_days} days</span>
                <h3 style={{ marginTop: '0.35rem', fontSize: '1.2rem' }}>{plan.name}</h3>
                <div className="plan-price" style={{ marginTop: '0.65rem' }}>
                  ${Number(plan.price).toFixed(2)}
                </div>
              </div>

              {user ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={buyingPlanId === plan._id}
                  onClick={() => handleBuyPlan(plan)}
                >
                  {buyingPlanId === plan._id ? 'Purchasing...' : 'Buy Membership'}
                </button>
              ) : (
                <Link to="/login" className="btn btn-outline">
                  Sign in to Buy
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {user && (
        <div>
          <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
            My Memberships ({memberships.length})
          </h2>
          <p className="section-subtitle">
            Stacked memberships automatically start the day after the latest active/upcoming one ends with no overlap.
          </p>

          <div className="users-table-wrap">
            <table className="users-table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Duration</th>
                  <th>Price</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {memberships.map((m) => {
                  const status = getMembershipStatus(m);
                  return (
                    <tr key={m._id}>
                      <td>{m.plan?.name || 'Plan'}</td>
                      <td>{m.plan?.duration_days ? `${m.plan.duration_days} days` : '-'}</td>
                      <td>{m.plan?.price != null ? `$${Number(m.plan.price).toFixed(2)}` : '-'}</td>
                      <td>{formatUtcDate(m.start_date)}</td>
                      <td>{formatUtcDate(m.end_date)}</td>
                      <td>
                        <span className={`status-pill ${status.className}`}>{status.label}</span>
                      </td>
                    </tr>
                  );
                })}
                {memberships.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--muted)' }}>
                      No memberships purchased yet.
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
