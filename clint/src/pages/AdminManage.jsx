import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

function toDateTimeLocalValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseFutureDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    return null;
  }
  return date;
}

export default function AdminManage() {
  const { user, accessToken, authLoading } = useAuth();

  const [plans, setPlans] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Create Plan form
  const [planForm, setPlanForm] = useState({ name: '', duration_days: '30', price: '' });
  const [creatingPlan, setCreatingPlan] = useState(false);

  // Edit Plan state
  const [editingPlanId, setEditingPlanId] = useState('');
  const [editPlanForm, setEditPlanForm] = useState({ name: '', duration_days: '', price: '' });

  // Create Class form
  const [classForm, setClassForm] = useState({
    title: '',
    trainer: '',
    start_at: '',
    capacity: '5',
  });
  const [creatingClass, setCreatingClass] = useState(false);

  // Edit Class state
  const [editingClassId, setEditingClassId] = useState('');
  const [editClassForm, setEditClassForm] = useState({
    title: '',
    trainer: '',
    start_at: '',
    capacity: '',
  });

  const fetchAdminData = useCallback(async () => {
    const [plansRes, classesRes] = await Promise.all([
      apiRequest('/plans'),
      apiRequest('/classes'),
    ]);
    return {
      plans: plansRes.data || [],
      classes: classesRes.data || [],
    };
  }, []);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    let active = true;
    fetchAdminData()
      .then((data) => {
        if (!active) return;
        setPlans(data.plans);
        setClasses(data.classes);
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
  }, [user, fetchAdminData]);

  async function loadData() {
    const data = await fetchAdminData();
    setPlans(data.plans);
    setClasses(data.classes);
  }

  async function handleCreatePlan(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const duration = Number(planForm.duration_days);
    const price = Number(planForm.price);
    if (!Number.isInteger(duration) || duration < 7 || duration > 365) {
      setError('Duration must be an integer between 7 and 365 days.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Price must be greater than 0.');
      return;
    }

    setCreatingPlan(true);
    try {
      await apiRequest('/plans', {
        method: 'POST',
        token: accessToken,
        body: {
          name: planForm.name.trim(),
          duration_days: duration,
          price,
        },
      });
      setPlanForm({ name: '', duration_days: '30', price: '' });
      setSuccess('Membership plan created successfully.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingPlan(false);
    }
  }

  function startEditPlan(plan) {
    setEditingPlanId(plan._id);
    setEditPlanForm({
      name: plan.name,
      duration_days: String(plan.duration_days),
      price: String(plan.price),
    });
  }

  async function handleSavePlan(id) {
    setError('');
    setSuccess('');
    const duration = Number(editPlanForm.duration_days);
    const price = Number(editPlanForm.price);
    if (!Number.isInteger(duration) || duration < 7 || duration > 365) {
      setError('Duration must be an integer between 7 and 365 days.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('Price must be greater than 0.');
      return;
    }

    try {
      await apiRequest(`/plans/${id}`, {
        method: 'PATCH',
        token: accessToken,
        body: {
          name: editPlanForm.name.trim(),
          duration_days: duration,
          price,
        },
      });
      setEditingPlanId('');
      setSuccess('Membership plan updated successfully.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeletePlan(id) {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/plans/${id}`, {
        method: 'DELETE',
        token: accessToken,
      });
      setSuccess('Membership plan deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateClass(e) {
    e.preventDefault();
    setError('');
    setSuccess('');

    const capacity = Number(classForm.capacity);
    const startDate = parseFutureDate(classForm.start_at);
    if (!startDate) {
      setError('Class start time must be in the future.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5) {
      setError('Class capacity must be an integer between 1 and 5.');
      return;
    }

    setCreatingClass(true);
    try {
      await apiRequest('/classes', {
        method: 'POST',
        token: accessToken,
        body: {
          title: classForm.title.trim(),
          trainer: classForm.trainer.trim(),
          start_at: startDate.toISOString(),
          capacity,
        },
      });
      setClassForm({ title: '', trainer: '', start_at: '', capacity: '5' });
      setSuccess('Fitness class created successfully.');
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingClass(false);
    }
  }

  function startEditClass(item) {
    setEditingClassId(item._id);
    setEditClassForm({
      title: item.title,
      trainer: item.trainer,
      start_at: toDateTimeLocalValue(item.start_at),
      capacity: String(item.capacity),
    });
  }

  async function handleSaveClass(item) {
    setError('');
    setSuccess('');

    const capacity = Number(editClassForm.capacity);
    const startDate = parseFutureDate(editClassForm.start_at);
    const confirmed = item.confirmed_bookings ?? 0;

    if (!startDate) {
      setError('Class start time must be in the future.');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5) {
      setError('Class capacity must be an integer between 1 and 5.');
      return;
    }
    if (capacity < confirmed) {
      setError(`Class capacity cannot be reduced below the number of confirmed bookings (${confirmed}).`);
      return;
    }

    try {
      await apiRequest(`/classes/${item._id}`, {
        method: 'PATCH',
        token: accessToken,
        body: {
          title: editClassForm.title.trim(),
          trainer: editClassForm.trainer.trim(),
          start_at: startDate.toISOString(),
          capacity,
        },
      });
      setEditingClassId('');
      setSuccess('Fitness class updated successfully.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteClass(id) {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/classes/${id}`, {
        method: 'DELETE',
        token: accessToken,
      });
      setSuccess('Fitness class deleted.');
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  if (authLoading) {
    return (
      <div className="container section">
        <p>Checking permissions...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container section">
        <div className="card" style={{ maxWidth: 480 }}>
          <h2>Authentication required</h2>
          <p style={{ margin: '0.5rem 0 1rem' }}>Sign in as an admin to manage plans and classes.</p>
          <Link to="/login" className="btn btn-primary btn-sm">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="container section">
        <div className="card" style={{ maxWidth: 480 }}>
          <h2>Admin access required</h2>
          <p style={{ margin: '0.5rem 0 1rem' }}>Only administrators can create or edit plans and classes.</p>
          <Link to="/plans" className="btn btn-outline btn-sm">
            Browse Plans
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="page-header">
        <div>
          <h1 className="section-title">Admin: Plans &amp; Classes</h1>
          <p className="section-subtitle">
            Create and manage membership plans (7–365 days, price &gt; 0) and fitness classes (future start, capacity 1–5).
          </p>
        </div>
        <div className="inline-actions">
          <Link to="/plans" className="btn btn-outline btn-sm">
            View Plans Page
          </Link>
          <Link to="/classes" className="btn btn-outline btn-sm">
            View Classes Page
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="split-grid">
        {/* Create Plan Form */}
        <div className="card">
          <h3>Create Membership Plan</h3>
          <p style={{ marginBottom: '1rem' }}>Duration must be 7–365 days and price greater than 0.</p>
          <form onSubmit={handleCreatePlan}>
            <div className="form-group">
              <label htmlFor="plan-name">Plan Name</label>
              <input
                id="plan-name"
                type="text"
                placeholder="Monthly Pro"
                value={planForm.name}
                onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                required
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="plan-duration">Duration (days)</label>
                <input
                  id="plan-duration"
                  type="number"
                  min={7}
                  max={365}
                  step={1}
                  value={planForm.duration_days}
                  onChange={(e) => setPlanForm({ ...planForm, duration_days: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="plan-price">Price ($)</label>
                <input
                  id="plan-price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="49.99"
                  value={planForm.price}
                  onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={creatingPlan}>
              {creatingPlan ? 'Creating Plan...' : 'Create Plan'}
            </button>
          </form>
        </div>

        {/* Create Class Form */}
        <div className="card">
          <h3>Create Fitness Class</h3>
          <p style={{ marginBottom: '1rem' }}>Start time must be in the future; capacity must be 1–5.</p>
          <form onSubmit={handleCreateClass}>
            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="class-title">Class Title</label>
                <input
                  id="class-title"
                  type="text"
                  placeholder="HIIT Morning"
                  value={classForm.title}
                  onChange={(e) => setClassForm({ ...classForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="class-trainer">Trainer</label>
                <input
                  id="class-trainer"
                  type="text"
                  placeholder="Coach Rahim"
                  value={classForm.trainer}
                  onChange={(e) => setClassForm({ ...classForm, trainer: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label htmlFor="class-start">Start Time</label>
                <input
                  id="class-start"
                  type="datetime-local"
                  value={classForm.start_at}
                  onChange={(e) => setClassForm({ ...classForm, start_at: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="class-capacity">Capacity (1–5)</label>
                <input
                  id="class-capacity"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={classForm.capacity}
                  onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })}
                  required
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={creatingClass}>
              {creatingClass ? 'Creating Class...' : 'Create Class'}
            </button>
          </form>
        </div>
      </div>

      {/* Plans Table */}
      <div style={{ marginBottom: '2.5rem' }}>
        <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
          Existing Plans ({plans.length})
        </h2>
        <div className="users-table-wrap" style={{ marginTop: '0.85rem' }}>
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Duration (days)</th>
                <th>Price ($)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} style={{ color: 'var(--muted)' }}>Loading plans...</td>
                </tr>
              ) : plans.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ color: 'var(--muted)' }}>No plans created yet.</td>
                </tr>
              ) : (
                plans.map((plan) => {
                  const isEditing = editingPlanId === plan._id;
                  return (
                    <tr key={plan._id}>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            value={editPlanForm.name}
                            onChange={(e) => setEditPlanForm({ ...editPlanForm, name: e.target.value })}
                          />
                        ) : (
                          plan.name
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            type="number"
                            min={7}
                            max={365}
                            step={1}
                            value={editPlanForm.duration_days}
                            onChange={(e) => setEditPlanForm({ ...editPlanForm, duration_days: e.target.value })}
                          />
                        ) : (
                          plan.duration_days
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={editPlanForm.price}
                            onChange={(e) => setEditPlanForm({ ...editPlanForm, price: e.target.value })}
                          />
                        ) : (
                          `$${Number(plan.price).toFixed(2)}`
                        )}
                      </td>
                      <td>
                        <div className="inline-actions">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleSavePlan(plan._id)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setEditingPlanId('')}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => startEditPlan(plan)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeletePlan(plan._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Classes Table */}
      <div>
        <h2 className="section-title" style={{ fontSize: '1.35rem' }}>
          Existing Classes ({classes.length})
        </h2>
        <p className="section-subtitle" style={{ marginBottom: '0.85rem' }}>
          Class capacity cannot be reduced below the number of confirmed bookings.
        </p>
        <div className="users-table-wrap">
          <table className="users-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Trainer</th>
                <th>Start Time</th>
                <th>Capacity</th>
                <th>Confirmed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--muted)' }}>Loading classes...</td>
                </tr>
              ) : classes.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: 'var(--muted)' }}>No classes created yet.</td>
                </tr>
              ) : (
                classes.map((item) => {
                  const isEditing = editingClassId === item._id;
                  const confirmed = item.confirmed_bookings ?? 0;
                  return (
                    <tr key={item._id}>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            value={editClassForm.title}
                            onChange={(e) => setEditClassForm({ ...editClassForm, title: e.target.value })}
                          />
                        ) : (
                          item.title
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            value={editClassForm.trainer}
                            onChange={(e) => setEditClassForm({ ...editClassForm, trainer: e.target.value })}
                          />
                        ) : (
                          item.trainer
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            type="datetime-local"
                            value={editClassForm.start_at}
                            onChange={(e) => setEditClassForm({ ...editClassForm, start_at: e.target.value })}
                          />
                        ) : (
                          new Date(item.start_at).toLocaleString()
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            className="table-input"
                            type="number"
                            min={1}
                            max={5}
                            step={1}
                            value={editClassForm.capacity}
                            onChange={(e) => setEditClassForm({ ...editClassForm, capacity: e.target.value })}
                          />
                        ) : (
                          item.capacity
                        )}
                      </td>
                      <td>{confirmed}</td>
                      <td>
                        <div className="inline-actions">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleSaveClass(item)}
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => setEditingClassId('')}
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() => startEditClass(item)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteClass(item._id)}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
