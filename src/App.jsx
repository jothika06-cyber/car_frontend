import React, { useEffect, useState } from 'react';
import {
  ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CarFront, Check,
  ChevronDown, Clock3, Fuel, Heart, MapPin, Menu, Search, ShieldCheck,
  SlidersHorizontal, Sparkles, Users, X, Zap,
} from 'lucide-react';
import { api } from './api.js';

const categories = ['All cars', 'Luxury', 'SUV', 'Electric', 'Convertible'];
const imageUrl = (id, width = 900) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

function App() {
  const [cars, setCars] = useState([]);
  const [carsLoading, setCarsLoading] = useState(true);
  const [carsError, setCarsError] = useState('');
  const [carsReload, setCarsReload] = useState(0);
  const [activeCategory, setActiveCategory] = useState('All cars');
  const [favorites, setFavorites] = useState([]);
  const [location, setLocation] = useState('Los Angeles, CA');
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCar, setSelectedCar] = useState(null);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (activeCategory !== 'All cars') params.set('category', activeCategory);
    if (searchTerm.trim()) params.set('search', searchTerm.trim());
    const query = params.toString();

    setCarsLoading(true);
    setCarsError('');
    api.get(`/cars/${query ? `?${query}` : ''}`)
      .then((results) => {
        if (active) setCars(results);
      })
      .catch((error) => {
        if (active) setCarsError(error.message);
      })
      .finally(() => {
        if (active) setCarsLoading(false);
      });

    return () => { active = false; };
  }, [activeCategory, carsReload, searchTerm]);

  const toggleFavorite = (id) => {
    setFavorites((current) => current.includes(id)
      ? current.filter((favorite) => favorite !== id)
      : [...current, id]);
  };

  const openBooking = (car) => {
    setSelectedCar(car);
    setBookingComplete(false);
    setBookingError('');
  };

  const closeBooking = () => {
    setSelectedCar(null);
    setBookingComplete(false);
    setBookingError('');
  };

  const scrollToCars = () => document.getElementById('cars')?.scrollIntoView({ behavior: 'smooth' });

  const submitBooking = async () => {
    setBookingLoading(true);
    setBookingError('');
    try {
      await api.post('/bookings/', {
        car: selectedCar.id,
        pickup_location: location,
        pickup_date: pickupDate,
        return_date: returnDate,
      });
      setBookingComplete(true);
    } catch (error) {
      setBookingError(error.message);
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="site-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Roam home">
          <span className="brand-mark"><span /></span>
          <span>roam<span className="brand-period">.</span></span>
        </a>
        <button className="menu-toggle" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
        <nav className={menuOpen ? 'main-nav nav-open' : 'main-nav'}>
          <a href="#cars" onClick={() => setMenuOpen(false)}>Explore cars</a>
          <a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#footer" onClick={() => setMenuOpen(false)}>About us</a>
          <a href="/manager">Manager</a>
        </nav>
        <div className="nav-actions">
          <button className="text-button" onClick={scrollToCars}>Become a host</button>
          <button className="profile-button" aria-label="Your profile"><span>J</span></button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <img
            className="hero-image"
            src={imageUrl('photo-1492144534655-ae79c964c9d7', 2000)}
            alt="Modern silver sports car ready for a road trip"
          />
          <div className="hero-overlay" />
          <div className="hero-content">
            <div className="eyebrow hero-eyebrow"><Sparkles size={14} /> THE ROAD IS YOURS</div>
            <h1>Find your way.<br /><span>Feel everything.</span></h1>
            <p>Good trips start with the right car.<br className="desktop-break" /> Find yours, and take the long way home.</p>
            <button className="hero-cta" onClick={scrollToCars}>Explore the collection <ArrowRight size={17} /></button>
          </div>
          <div className="hero-note"><span className="note-line" /> YOUR NEXT CHAPTER STARTS HERE</div>
          <div className="hero-count"><strong>01</strong><span>/</span> 06</div>
        </section>

        <section className="search-section" aria-label="Search for a car">
          <div className="search-panel">
            <label className="search-field location-field">
              <span className="field-icon"><MapPin size={17} /></span>
              <span className="field-copy">
                <span className="field-label">Pick-up location</span>
                <input aria-label="Pick-up location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Where to?" />
              </span>
            </label>
            <label className="search-field">
              <span className="field-icon"><CalendarDays size={17} /></span>
              <span className="field-copy">
                <span className="field-label">Pick-up date</span>
                <input aria-label="Pick-up date" type="date" value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} />
              </span>
            </label>
            <label className="search-field">
              <span className="field-icon"><CalendarDays size={17} /></span>
              <span className="field-copy">
                <span className="field-label">Return date</span>
                <input aria-label="Return date" type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} />
              </span>
            </label>
            <button className="search-button" onClick={scrollToCars}><Search size={18} /><span>Find a car</span></button>
          </div>
          <div className="search-caption"><span><Check size={13} /> Free cancellation</span><i /> <span>No hidden fees</span><i /> <span>Instant booking</span></div>
        </section>

        <section className="collection section-wrap" id="cars">
          <div className="section-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-dot" /> THE COLLECTION</div>
              <h2>Cars for the <span>feeling.</span></h2>
              <p className="section-description">From city streets to open roads. Pick the one that feels like you.</p>
            </div>
            <button className="view-all-button" onClick={() => { setActiveCategory('All cars'); setSearchTerm(''); }}>
              View all cars <ArrowUpRight size={17} />
            </button>
          </div>

          <div className="collection-toolbar">
            <div className="category-list" role="tablist" aria-label="Filter by car type">
              {categories.map((category) => (
                <button
                  key={category}
                  className={activeCategory === category ? 'category-tab active' : 'category-tab'}
                  role="tab"
                  aria-selected={activeCategory === category}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <label className="car-search">
              <Search size={15} />
              <input aria-label="Search cars" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search cars" />
            </label>
            <button className="filter-button" onClick={() => { setActiveCategory('All cars'); setSearchTerm(''); }}>
              <SlidersHorizontal size={15} /> <span>Reset filters</span>
            </button>
          </div>

          {carsError ? (
            <div className="empty-state"><CarFront size={30} /><h3>Cars are unavailable</h3><p>{carsError}</p><button onClick={() => setCarsReload((value) => value + 1)}>Try again</button></div>
          ) : carsLoading ? (
            <div className="empty-state"><p>Finding your next drive…</p></div>
          ) : cars.length > 0 ? (
            <div className="car-grid">
              {cars.map((car, index) => (
                <article className="car-card" key={car.id} style={{ '--card-order': index }}>
                  <div className="car-image-wrap">
                    <img src={imageUrl(car.image, 950)} alt={`${car.name} available to rent`} loading="lazy" />
                    {car.badge && <span className="car-badge">{car.badge}</span>}
                    <button
                      className={favorites.includes(car.id) ? 'favorite-button is-favorite' : 'favorite-button'}
                      onClick={() => toggleFavorite(car.id)}
                      aria-label={favorites.includes(car.id) ? `Remove ${car.name} from favorites` : `Add ${car.name} to favorites`}
                      aria-pressed={favorites.includes(car.id)}
                    >
                      <Heart size={17} fill={favorites.includes(car.id) ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                  <div className="car-info">
                    <div className="car-title-row">
                      <div><span className="car-type">{car.type}</span><h3>{car.name}</h3></div>
                      <span className="rating"><span>★</span> {car.rating}</span>
                    </div>
                    <div className="car-specs"><span><Users size={14} /> {car.seats} seats</span><i /><span>{car.transmission}</span><i /><span><Fuel size={14} /> {car.fuel}</span></div>
                    <div className="car-bottom">
                      <span className="trip-count">{car.trips} trips</span>
                      <span className="car-price"><strong>${car.price}</strong><span> / day</span></span>
                    </div>
                    <button className="card-book-button" onClick={() => openBooking(car)}>View car <ArrowRight size={15} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state"><CarFront size={30} /><h3>No cars found</h3><p>Try another search or clear your filters.</p><button onClick={() => { setActiveCategory('All cars'); setSearchTerm(''); }}>Show all cars</button></div>
          )}
          <button className="load-more" onClick={() => { setActiveCategory('All cars'); setSearchTerm(''); }}>Discover all cars <ArrowDown size={16} /></button>
        </section>

        <section className="experience" id="how-it-works">
          <div className="experience-image">
            <img src={imageUrl('photo-1500530855697-b586d89ba3ee', 1200)} alt="A winding mountain road through a scenic landscape" loading="lazy" />
            <div className="image-caption"><span className="caption-dot" /> SOMEWHERE, NOT SOMEWHERE IN PARTICULAR</div>
          </div>
          <div className="experience-content">
            <div className="eyebrow"><span className="eyebrow-dot" /> THE ROAM DIFFERENCE</div>
            <h2>More than a ride.<br /><span>A reason to go.</span></h2>
            <p>Skip the ordinary. Every Roam car is handpicked for the drive, hosted by someone who knows it best, and ready when you are.</p>
            <div className="benefit-list">
              <div><span className="benefit-icon"><ShieldCheck size={18} /></span><span><strong>Good hands, always</strong><small>Every host and car is carefully verified.</small></span><Check size={15} /></div>
              <div><span className="benefit-icon"><Zap size={18} /></span><span><strong>Yours in a few taps</strong><small>Book in minutes. Hit the road on your time.</small></span><Check size={15} /></div>
              <div><span className="benefit-icon"><Clock3 size={18} /></span><span><strong>Plans change. We get it.</strong><small>Flexible cancellation on most bookings.</small></span><Check size={15} /></div>
            </div>
            <button className="dark-cta" onClick={scrollToCars}>Find your next drive <ArrowRight size={16} /></button>
          </div>
        </section>

        <section className="closing-banner">
          <div><span className="eyebrow"><span className="eyebrow-dot" /> THE OPEN ROAD IS CALLING</span><h2>Where will you go <span>first?</span></h2></div>
          <button onClick={scrollToCars}>Let’s find out <ArrowRight size={17} /></button>
          <span className="closing-sun" />
        </section>
      </main>

      <footer className="footer" id="footer">
        <a className="brand footer-brand" href="#home"><span className="brand-mark"><span /></span><span>roam<span className="brand-period">.</span></span></a>
        <p>Go where you feel.</p>
        <div className="footer-links"><a href="#cars">Explore</a><a href="#how-it-works">Our story</a><a href="#home">Instagram <ArrowUpRight size={12} /></a></div>
        <span className="copyright">© 2025 ROAM, INC.</span>
      </footer>

      {selectedCar && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeBooking(); }}>
          <section className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title">
            <button className="modal-close" onClick={closeBooking} aria-label="Close booking dialog"><X size={19} /></button>
            {bookingComplete ? (
              <div className="booking-success">
                <span className="success-icon"><Check size={26} /></span>
                <span className="eyebrow"><span className="eyebrow-dot" /> YOU’RE GOING PLACES</span>
                <h2>It’s a date.</h2>
                <p>Your {selectedCar.name} booking request is ready. We’ll take it from here.</p>
                <button className="dark-cta" onClick={closeBooking}>Back to exploring <ArrowRight size={16} /></button>
              </div>
            ) : (
              <>
                <img className="modal-car-image" src={imageUrl(selectedCar.image, 900)} alt={selectedCar.name} />
                <span className="eyebrow"><span className="eyebrow-dot" /> YOUR NEXT DRIVE</span>
                <h2 id="booking-title">{selectedCar.name}</h2>
                <p className="modal-subtitle">{selectedCar.type} <span>·</span> ★ {selectedCar.rating} <span>·</span> {selectedCar.seats} seats</p>
                <div className="booking-details">
                  <div><MapPin size={16} /><span><small>Pick-up</small><strong>{location || 'Choose a location'}</strong></span><ChevronDown size={15} /></div>
                  <div><CalendarDays size={16} /><span><small>Pick-up date</small><input aria-label="Booking pick-up date" type="date" required value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} /></span></div>
                  <div><CalendarDays size={16} /><span><small>Return date</small><input aria-label="Booking return date" type="date" required value={returnDate} onChange={(event) => setReturnDate(event.target.value)} /></span></div>
                </div>
                <div className="modal-price"><span>From <strong>${selectedCar.price}</strong> / day</span><span>Free cancellation</span></div>
                {bookingError && <div className="booking-error" role="alert">{bookingError}</div>}
                <button className="modal-submit" onClick={submitBooking} disabled={bookingLoading || !location.trim() || !pickupDate || !returnDate || returnDate <= pickupDate}>{bookingLoading ? 'Sending request…' : 'Continue to book'} <ArrowRight size={17} /></button>
                <p className="modal-disclaimer">You won’t be charged yet.</p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
