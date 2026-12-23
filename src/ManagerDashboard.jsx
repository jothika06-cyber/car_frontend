import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft, CarFront, Check, CircleDollarSign, ClipboardList,
  LogOut, Plus, RefreshCw, Save, Trash2, X,
} from 'lucide-react';
import { api } from './api.js';
import './manager.css';

const emptyCar = {
  name: '',
  category: 'SUV',
  image: '',
  price: '',
  rating: '0',
  trips: '0',
  seats: '5',
  fuel: 'Petrol',
  transmission: 'Automatic',
  badge: '',
  is_available: true,
};

const money = (amount) => `$${Number(amount || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const dateLabel = (value) => new Date(`${value}T00:00:00`).toLocaleDateString();

function SalesGraph({ sales }) {
  const width = 720;
  const height = 260;
  const left = 58;
  const right = 18;
  const top = 16;
  const bottom = 40;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maximum = Math.max(0, ...sales.map((month) => Number(month.value)));
  const rawStep = maximum > 0 ? maximum / 4 : 0.25;
  const stepMagnitude = 10 ** Math.floor(Math.log10(rawStep));
  const tickSize = maximum > 0
    ? Math.ceil(rawStep / stepMagnitude) * stepMagnitude
    : 0.25;
  const axisMaximum = tickSize * 4;
  const points = sales.map((month, index) => ({
    ...month,
    x: left + (sales.length > 1 ? (index / (sales.length - 1)) * plotWidth : plotWidth / 2),
    y: top + plotHeight - (Number(month.value) / axisMaximum) * plotHeight,
  }));
  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${top + plotHeight} L ${points[0].x} ${top + plotHeight} Z`
    : '';
  const axisLabel = (value) => value >= 1000
    ? `$${Number((value / 1000).toFixed(value >= 10000 ? 0 : 1))}k`
    : value > 0 && value < 1
      ? `$${value.toFixed(2)}`
      : `$${Math.round(value)}`;

  return (
    <svg className="manager-sales-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Estimated value of confirmed bookings over the last six months">
      <defs>
        <linearGradient id="sales-area-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#9a7af0" stopOpacity=".28" />
          <stop offset="100%" stopColor="#9a7af0" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((tick) => {
        const y = top + (tick / 4) * plotHeight;
        const value = axisMaximum - tick * tickSize;
        return (
          <g key={tick}>
            <line className="manager-chart-grid" x1={left} x2={width - right} y1={y} y2={y} />
            <text className="manager-chart-axis-label" x={left - 12} y={y + 3} textAnchor="end">{axisLabel(value)}</text>
          </g>
        );
      })}
      {areaPath && <path d={areaPath} fill="url(#sales-area-fill)" />}
      {linePath && <path className="manager-chart-line" d={linePath} />}
      {points.map((point) => (
        <g key={point.label}>
          <circle className="manager-chart-point" cx={point.x} cy={point.y} r="4">
            <title>{point.label}: {money(point.value)}</title>
          </circle>
          <text className="manager-chart-month" x={point.x} y={height - 12} textAnchor="middle">{point.label}</text>
        </g>
      ))}
    </svg>
  );
}

function ManagerDashboard() {
  const [manager, setManager] = useState(null);
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [editingCar, setEditingCar] = useState(null);
  const [activeTab, setActiveTab] = useState('bookings');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refreshDashboard = useCallback(async () => {
    setError('');
    try {
      const summary = await api.get('/manager/summary/');
      setManager(summary.manager);
      setDashboard(summary);
      const [carList, bookingList] = await Promise.all([
        api.get('/manager/cars/'),
        api.get('/manager/bookings/'),
      ]);
      setCars(carList);
      setBookings(bookingList);
    } catch (requestError) {
      if (requestError.message.includes('Authentication credentials') ||
          requestError.message.includes('staff access') ||
          requestError.message.includes('permission to perform this action') ||
          requestError.message.includes('credentials were not provided')) {
        setManager(null);
        setDashboard(null);
        return;
      }
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      await api.csrf();
      await api.post('/auth/login/', credentials);
      await refreshDashboard();
    } catch (requestError) {
      setLoginError(requestError.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    setError('');
    try {
      await api.csrf();
      await api.post('/auth/logout/', {});
      setManager(null);
      setDashboard(null);
      setBookings([]);
      setCars([]);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const saveCar = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      ...Object.fromEntries(formData.entries()),
      price: Number(formData.get('price')),
      rating: Number(formData.get('rating') || 0),
      trips: Number(formData.get('trips') || 0),
      seats: Number(formData.get('seats')),
      is_available: formData.get('is_available') === 'on',
    };
    try {
      if (editingCar?.id) {
        await api.put(`/manager/cars/${editingCar.id}/`, payload);
        setNotice('Car details saved.');
      } else {
        await api.post('/manager/cars/', payload);
        setNotice('Car added to the collection.');
      }
      setEditingCar(null);
      await refreshDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const deleteCar = async (car) => {
    if (!window.confirm(`Delete ${car.name}? Cars with bookings cannot be deleted.`)) return;
    setError('');
    setNotice('');
    try {
      await api.delete(`/manager/cars/${car.id}/`);
      setNotice('Car deleted.');
      await refreshDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const updateBooking = async (booking, status) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/manager/bookings/${booking.id}/`, { status });
      setNotice(`Booking #${booking.id} updated.`);
      await refreshDashboard();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  if (!manager) {
    return (
      <main className="manager-login-page">
        <a className="manager-back-link" href="/"><ArrowLeft size={16} /> Back to Roam</a>
        <form className="manager-login-card" onSubmit={handleLogin}>
          <span className="manager-mark"><CarFront size={22} /></span>
          <span className="manager-kicker">ROAM OPERATIONS</span>
          <h1>Manager sign in</h1>
          <p>Sign in with a staff account to manage cars and bookings.</p>
          {loginError && <div className="manager-alert manager-alert-error" role="alert">{loginError}</div>}
          <label>Username<input autoComplete="username" required value={credentials.username} onChange={(event) => setCredentials({ ...credentials, username: event.target.value })} /></label>
          <label>Password<input autoComplete="current-password" type="password" required value={credentials.password} onChange={(event) => setCredentials({ ...credentials, password: event.target.value })} /></label>
          <button className="manager-primary-button" disabled={loginLoading}>{loginLoading ? 'Signing in…' : 'Sign in to dashboard'}</button>
        </form>
      </main>
    );
  }

  return (
    <main className="manager-page">
      <header className="manager-header">
        <a className="manager-brand" href="/"><span className="brand-mark"><span /></span> roam<span>.</span><small>MANAGER</small></a>
        <div className="manager-header-actions">
          <span>Signed in as <strong>{manager.username}</strong></span>
          <button className="manager-secondary-button" onClick={refreshDashboard} aria-label="Refresh dashboard"><RefreshCw size={15} /></button>
          <button className="manager-secondary-button" onClick={handleLogout}><LogOut size={15} /> Sign out</button>
        </div>
      </header>

      <div className="manager-content">
        <div className="manager-heading">
          <div><span className="manager-kicker">ROAM OPERATIONS</span><h1>Manager dashboard</h1><p>Keep your fleet ready and every booking on track.</p></div>
          <a className="manager-back-link" href="/"><ArrowLeft size={15} /> View storefront</a>
        </div>

        {error && <div className="manager-alert manager-alert-error" role="alert">{error}</div>}
        {notice && <div className="manager-alert manager-alert-success" role="status">{notice}</div>}

        {dashboard ? (
          <>
            <section className="manager-stats">
              <article><span className="manager-stat-icon"><CarFront size={19} /></span><span>Total cars</span><strong>{dashboard.total_cars}</strong><small>{dashboard.available_cars} available to book</small></article>
              <article><span className="manager-stat-icon"><ClipboardList size={19} /></span><span>Total bookings</span><strong>{dashboard.total_bookings}</strong><small>{dashboard.pending_bookings} awaiting review</small></article>
              <article><span className="manager-stat-icon"><Check size={19} /></span><span>Confirmed</span><strong>{dashboard.confirmed_bookings}</strong><small>Confirmed bookings</small></article>
              <article><span className="manager-stat-icon"><CircleDollarSign size={19} /></span><span>Confirmed value</span><strong>{money(dashboard.booking_value)}</strong><small>Estimated, all time</small></article>
            </section>

            <section className="manager-sales-panel" aria-labelledby="manager-sales-title">
              <div className="manager-sales-heading">
                <div><span className="manager-kicker">REVENUE TREND</span><h2 id="manager-sales-title">Sales overview</h2><p>Estimated value of confirmed bookings · last 6 months</p></div>
                <div className="manager-sales-total"><strong>{money(dashboard.sales.reduce((sum, month) => sum + Number(month.value), 0))}</strong><small>Last 6 months</small></div>
              </div>
              <SalesGraph sales={dashboard.sales} />
            </section>

            <section className="manager-panel">
              <div className="manager-tabs">
                <button className={activeTab === 'bookings' ? 'manager-tab active' : 'manager-tab'} onClick={() => setActiveTab('bookings')}>Bookings <span>{bookings.length}</span></button>
                <button className={activeTab === 'cars' ? 'manager-tab active' : 'manager-tab'} onClick={() => setActiveTab('cars')}>Cars <span>{cars.length}</span></button>
              </div>

              {activeTab === 'bookings' ? (
                <div className="manager-table-wrap">
                  <table className="manager-table">
                    <thead><tr><th>Booking</th><th>Car</th><th>Pick-up</th><th>Dates</th><th>Status</th><th>Actions</th></tr></thead>
                    <tbody>
                      {bookings.map((booking) => (
                        <tr key={booking.id}>
                          <td>#{booking.id}<small>{new Date(booking.created_at).toLocaleDateString()}</small></td>
                          <td>{booking.car_name}</td>
                          <td>{booking.pickup_location}</td>
                          <td>{dateLabel(booking.pickup_date)}<small>to {dateLabel(booking.return_date)}</small></td>
                          <td><span className={`booking-status status-${booking.status}`}>{booking.status}</span></td>
                          <td className="manager-actions">
                            {booking.status === 'pending' && <button className="manager-action-confirm" onClick={() => updateBooking(booking, 'confirmed')}>Confirm</button>}
                            {booking.status !== 'cancelled' && <button className="manager-action-cancel" onClick={() => updateBooking(booking, 'cancelled')}>Cancel</button>}
                          </td>
                        </tr>
                      ))}
                      {bookings.length === 0 && <tr><td colSpan="6" className="manager-empty">No bookings yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              ) : (
                <>
                  <div className="manager-section-title"><div><h2>Fleet inventory</h2><p>Add vehicles or update availability and listing details.</p></div><button className="manager-primary-button manager-add-button" onClick={() => setEditingCar({ ...emptyCar })}><Plus size={16} /> Add a car</button></div>
                  <div className="manager-table-wrap">
                    <table className="manager-table">
                      <thead><tr><th>Vehicle</th><th>Category</th><th>Price / day</th><th>Availability</th><th>Actions</th></tr></thead>
                      <tbody>
                        {cars.map((car) => (
                          <tr key={car.id}>
                            <td>{car.name}<small>{car.seats} seats · {car.fuel}</small></td>
                            <td>{car.category}</td>
                            <td>{money(car.price)}</td>
                            <td><span className={`booking-status ${car.is_available ? 'status-confirmed' : 'status-cancelled'}`}>{car.is_available ? 'Available' : 'Hidden'}</span></td>
                            <td className="manager-actions"><button className="manager-action-confirm" onClick={() => setEditingCar({ ...car })}>Edit</button><button className="manager-icon-danger" onClick={() => deleteCar(car)} aria-label={`Delete ${car.name}`}><Trash2 size={15} /></button></td>
                          </tr>
                        ))}
                        {cars.length === 0 && <tr><td colSpan="5" className="manager-empty">No cars in the fleet yet.</td></tr>}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>
          </>
        ) : (
          <section className="manager-loading"><RefreshCw size={19} /> Loading manager dashboard…</section>
        )}
      </div>

      {editingCar && (
        <div className="manager-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingCar(null); }}>
          <form className="manager-car-form" onSubmit={saveCar}>
            <button type="button" className="manager-modal-close" onClick={() => setEditingCar(null)} aria-label="Close"><X size={18} /></button>
            <span className="manager-kicker">FLEET INVENTORY</span>
            <h2>{editingCar.id ? 'Edit car' : 'Add a car'}</h2>
            <div className="manager-form-grid">
              <label className="manager-field-wide">Car name<input name="name" required defaultValue={editingCar.name} /></label>
              <label>Category<select name="category" defaultValue={editingCar.category}>{['Luxury', 'SUV', 'Electric', 'Convertible', 'Sedan', 'Sports'].map((category) => <option key={category}>{category}</option>)}</select></label>
              <label>Image ID<input name="image" required defaultValue={editingCar.image} placeholder="Unsplash photo ID" /></label>
              <label>Price / day<input name="price" type="number" min="0" step="0.01" required defaultValue={editingCar.price} /></label>
              <label>Rating<input name="rating" type="number" min="0" max="5" step="0.01" defaultValue={editingCar.rating} /></label>
              <label>Seats<input name="seats" type="number" min="1" max="99" required defaultValue={editingCar.seats} /></label>
              <label>Fuel<input name="fuel" required defaultValue={editingCar.fuel} /></label>
              <label>Transmission<input name="transmission" required defaultValue={editingCar.transmission} /></label>
              <label>Badge<input name="badge" defaultValue={editingCar.badge} /></label>
              <label className="manager-checkbox"><input name="is_available" type="checkbox" defaultChecked={editingCar.is_available} /> Show as available</label>
            </div>
            <div className="manager-form-actions"><button type="button" className="manager-secondary-button" onClick={() => setEditingCar(null)}>Cancel</button><button className="manager-primary-button" disabled={busy}><Save size={15} /> {busy ? 'Saving…' : 'Save car'}</button></div>
          </form>
        </div>
      )}
    </main>
  );
}

export default ManagerDashboard;
