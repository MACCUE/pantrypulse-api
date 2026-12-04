import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/$/, '');

function listingArtwork(listing) {
  const category = (listing.category || '').toLowerCase();
  if (category.includes('fruit') || category.includes('bakery')) return '/food-box.png';
  if (category.includes('vegetable') || category.includes('produce')) return '/community-basket.png';
  return '/food-box.png';
}

function App() {
  const [listings, setListings] = useState([]);
  const [summary, setSummary] = useState({ completedPickups: 0, estimatedKgSaved: 0, estimatedMealsEquiv: 0 });
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showReserve, setShowReserve] = useState(null);
  const [showPublish, setShowPublish] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [actionMessage, setActionMessage] = useState('');

  async function loadData() {
    setLoading(true);
    setError('');
    try {
      const [listingResponse, summaryResponse, reservationResponse] = await Promise.all([
        fetch(`${API_URL}/listings`),
        fetch(`${API_URL}/impact-logs/summary`),
        fetch(`${API_URL}/reservations`),
      ]);
      if (!listingResponse.ok || !summaryResponse.ok || !reservationResponse.ok) {
        throw new Error('The API is unavailable');
      }
      setListings(await listingResponse.json());
      setSummary(await summaryResponse.json());
      setReservations(await reservationResponse.json());
    } catch (err) {
      setError(err.message || 'Could not load PantryPulse data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const visibleListings = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return listings;
    return listings.filter((listing) =>
      [listing.title, listing.category, listing.description]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle)),
    );
  }, [listings, query]);

  async function reserveListing(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setActionMessage('');
    try {
      const response = await fetch(`${API_URL}/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: showReserve.id,
          recipientId: form.get('recipientId'),
          quantity: Number(form.get('quantity')),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Reservation failed');
      setActionMessage(`Reserved successfully. Pickup code: ${body.pickupCode}`);
      setShowReserve(null);
      await loadData();
    } catch (err) {
      setActionMessage(err.message);
    }
  }

  async function publishListing(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setActionMessage('');
    try {
      const response = await fetch(`${API_URL}/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donorId: form.get('donorId'),
          title: form.get('title'),
          description: form.get('description'),
          category: form.get('category'),
          totalQuantity: Number(form.get('quantity')),
          unit: form.get('unit'),
          expiresAt: form.get('expiresAt'),
          pickupStart: form.get('pickupStart'),
          pickupEnd: form.get('pickupEnd'),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Could not publish listing');
      setActionMessage('Listing published successfully.');
      setShowPublish(false);
      await loadData();
    } catch (err) {
      setActionMessage(err.message);
    }
  }

  async function completePickup(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setActionMessage('');
    try {
      const reservationId = form.get('reservationId');
      const pickupCode = String(form.get('pickupCode')).trim().toUpperCase();
      const response = await fetch(`${API_URL}/reservations/${reservationId}/complete`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pickupCode }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Could not complete pickup');
      setActionMessage('Pickup completed successfully. Impact has been recorded.');
      event.currentTarget.reset();
      await loadData();
    } catch (err) {
      setActionMessage(err.message);
    }
  }

  return (
    <main>
      <nav className="nav">
        <a className="brand" href="#" aria-label="PantryPulse home">
          <span className="brand-mark">P</span>
          <span>PantryPulse</span>
        </a>
        <div className="nav-actions">
          <button className="outline-button" type="button" onClick={() => setShowPublish(true)}>Publish food</button>
          <button className="outline-button" type="button" onClick={loadData}>Refresh</button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy-block">
          <p className="eyebrow">SDG 2 · Zero Hunger</p>
          <h1>Turn surplus food into shared meals.</h1>
          <p className="hero-copy">
            Discover available community food, reserve what you need, and track the impact of every completed pickup.
          </p>
        </div>
        <div className="hero-visual" aria-label="Illustration of community food sharing">
          <img src="/pantry-hero.png" alt="A stocked pantry with grains, oil, canned food, and essentials" />
          <div className="impact-card" aria-label="Community impact summary">
            <img className="impact-art" src="/community-basket.png" alt="" />
            <p>Community impact</p>
            <strong>{summary.completedPickups}</strong>
            <span>completed pickups</span>
            <div className="impact-grid">
              <div><strong>{Number(summary.estimatedKgSaved).toFixed(1)} kg</strong><span>saved</span></div>
              <div><strong>{summary.estimatedMealsEquiv}</strong><span>meals</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="catalog">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Available now</p>
            <h2>Surplus food listings</h2>
          </div>
          <label className="search">
            <span className="sr-only">Search listings</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search food or category"
            />
          </label>
        </div>

        {loading && <div className="state-card">Loading available food…</div>}
        {!loading && error && <div className="state-card error">{error}</div>}
        {!loading && !error && visibleListings.length === 0 && (
          <div className="state-card">No listings match this search.</div>
        )}

        {actionMessage && <div className="action-message">{actionMessage}</div>}

        <div className="listing-grid">
          {visibleListings.map((listing) => (
            <article className="listing-card" key={listing.id}>
              <img className="listing-art" src={listingArtwork(listing)} alt="" />
              <div className="listing-top">
                <span className="category">{listing.category}</span>
                <span className={`status ${listing.status.toLowerCase()}`}>{listing.status}</span>
              </div>
              <h3>{listing.title}</h3>
              <p>{listing.description || 'Surplus food shared through the community.'}</p>
              <dl>
                <div><dt>Available</dt><dd>{listing.remainingQuantity} {listing.unit}</dd></div>
                <div><dt>Pickup until</dt><dd>{new Date(listing.pickupEnd).toLocaleString()}</dd></div>
              </dl>
              {listing.status === 'AVAILABLE' && listing.remainingQuantity > 0 && (
                <button className="reserve-button" type="button" onClick={() => setShowReserve(listing)}>
                  Reserve food
                </button>
              )}
            </article>
          ))}
        </div>

        <section className="pickup-section" aria-labelledby="pickup-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Pickup desk</p>
              <h2 id="pickup-heading">Complete a reservation</h2>
            </div>
          </div>
          <form className="pickup-form" onSubmit={completePickup}>
            <label>
              Reservation
              <select name="reservationId" required defaultValue="">
                <option value="" disabled>Select a reservation</option>
                {reservations
                  .filter((reservation) => reservation.status === 'RESERVED')
                  .map((reservation) => (
                    <option key={reservation.id} value={reservation.id}>
                      {reservation.id} - {reservation.quantityClaimed}
                    </option>
                  ))}
              </select>
              </label>
              <label>
                Pickup code
                <input
                  name="pickupCode"
                  minLength="6"
                  maxLength="6"
                  pattern="[A-Fa-f0-9]{6}"
                  placeholder="ABC123"
                  required
                />
              </label>
            <button className="primary-button" type="submit">Complete pickup</button>
          </form>
        </section>
      </section>

      {showReserve && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowReserve(null)}>
          <form className="modal" onSubmit={reserveListing} onMouseDown={(event) => event.stopPropagation()}>
            <p className="eyebrow">Reserve</p>
            <h2>{showReserve.title}</h2>
            <label>Recipient user ID<input name="recipientId" required /></label>
            <label>Quantity<input name="quantity" type="number" min="1" max={showReserve.remainingQuantity} required /></label>
            <div className="modal-actions">
              <button className="outline-button" type="button" onClick={() => setShowReserve(null)}>Cancel</button>
              <button className="primary-button" type="submit">Confirm reservation</button>
            </div>
          </form>
        </div>
      )}

      {showPublish && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowPublish(false)}>
          <form className="modal wide" onSubmit={publishListing} onMouseDown={(event) => event.stopPropagation()}>
            <p className="eyebrow">Share surplus</p>
            <h2>Publish a food listing</h2>
            <div className="form-grid">
              <label>Donor user ID<input name="donorId" required /></label>
              <label>Title<input name="title" minLength="2" required /></label>
              <label>Category<input name="category" required /></label>
              <label>Quantity<input name="quantity" type="number" min="1" required /></label>
              <label>Unit<input name="unit" placeholder="kg, items, litres" required /></label>
              <label>Expires at<input name="expiresAt" type="datetime-local" required /></label>
              <label>Pickup starts<input name="pickupStart" type="datetime-local" required /></label>
              <label>Pickup ends<input name="pickupEnd" type="datetime-local" required /></label>
              <label className="full">Description<textarea name="description" rows="3" /></label>
            </div>
            <div className="modal-actions">
              <button className="outline-button" type="button" onClick={() => setShowPublish(false)}>Cancel</button>
              <button className="primary-button" type="submit">Publish listing</button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
