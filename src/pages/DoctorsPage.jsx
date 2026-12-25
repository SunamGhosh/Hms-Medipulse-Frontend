import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Star, Users, Loader2, Search, X, Heart, LayoutGrid, Stethoscope } from 'lucide-react';
import toast from 'react-hot-toast';
import RoleSelectionModal from '../components/RoleSelectionModal';
import BookAppointmentModal from '../components/BookAppointmentModal';
import SignupModal from '../components/SignupModal';
import ProfileDropdown from '../components/ProfileDropdown';
import UserSidebar from '../components/UserSidebar';
import Footer from '../components/Footer';
import MobileNavMenu from '../components/MobileNavMenu';
import './DoctorsPage.css';

import API_BASE_URL from '../config/api';

const API = API_BASE_URL;

const DoctorsPage = () => {
  const [allDoctors, setAllDoctors] = useState([]);
  const [specializations, setSpecializations] = useState([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [wishlistDoctorIds, setWishlistDoctorIds] = useState(new Set());
  const [wishlistDoctorCount, setWishlistDoctorCount] = useState(0);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);
  const [bookDoctorId, setBookDoctorId] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const token = localStorage.getItem('userToken');
  const dashboardPath = token ? '/user/dashboard' : null;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (window.innerWidth <= 1024) return true;
    const saved = localStorage.getItem('userSidebarCollapsed');
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 1024) setSidebarCollapsed(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);


  const handleBookAppointment = (doctorId) => {
    const token = localStorage.getItem('userToken');
    if (!token) {
      setIsRoleModalOpen(true);
      return;
    }
    setBookDoctorId(doctorId);
    setIsBookModalOpen(true);
  };

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API}/doctor/active`);
        const data = await res.json();
        if (res.ok && data.doctors) {
          const docs = data.doctors.map(doc => ({
            id: doc._id,
            name: `Dr. ${doc.first_name} ${doc.last_name}`,
            specialty: doc.specialization,
            credentials: doc.qualification,
            experience: `${doc.experience_year}y`,
            hours: `${doc.work_time_start}-${doc.work_time_end}`,
            patients: '200+', // fallback stat
            image: (doc.profile_img && !doc.profile_img.includes('placeholder')) 
              ? doc.profile_img 
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.first_name)}+${encodeURIComponent(doc.last_name)}&background=0d9488&color=fff&size=400&font-size=0.33`
          }));
          setAllDoctors(docs);
          
          const uniqueSpecs = [...new Set(docs.map(d => d.specialty))].filter(Boolean);
          setSpecializations(uniqueSpecs);
        }
      } catch (error) {
        console.error("Failed to fetch doctors:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchDoctors();
    if (token) {
      fetchDoctorWishlist();
    }
  }, [token]);

  const fetchDoctorWishlist = async () => {
    try {
      const res = await fetch(`${API}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        const ids = data.doctor_ids || [];
        setWishlistDoctorIds(new Set(ids));
        setWishlistDoctorCount(typeof data.total_doctors === 'number' ? data.total_doctors : ids.length);
      }
    } catch (err) {
      console.error('Error fetching doctor wishlist:', err);
    }
  };

  const handleToggleDoctorWishlist = async (doctorId, e) => {
    if (e) e.stopPropagation();
    if (!token) {
      toast.error('Please login to save doctors to your wishlist.');
      setIsRoleModalOpen(true);
      return;
    }

    const wasWishlisted = wishlistDoctorIds.has(doctorId);
    const updatedSet = new Set(wishlistDoctorIds);
    if (wasWishlisted) {
      updatedSet.delete(doctorId);
    } else {
      updatedSet.add(doctorId);
    }
    setWishlistDoctorIds(updatedSet);
    setWishlistDoctorCount(updatedSet.size);

    try {
      const res = await fetch(`${API}/wishlist/doctor/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ doctor_id: doctorId })
      });
      const data = await res.json();
      if (data.success) {
        if (data.in_wishlist) {
          toast.success('Added doctor to wishlist ❤️');
        } else {
          toast('Removed doctor from wishlist', { icon: '🤍' });
        }
        if (typeof data.total_doctors === 'number') {
          setWishlistDoctorCount(data.total_doctors);
        }
      } else {
        fetchDoctorWishlist();
        toast.error(data.message || 'Failed to update wishlist');
      }
    } catch (error) {
      console.error('Error updating doctor wishlist:', error);
      fetchDoctorWishlist();
      toast.error('Failed to update wishlist');
    }
  };

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setActiveSearchQuery(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearchQuery('');
  };

  const filteredDoctors = allDoctors.filter(doc => {
    if (showWishlistOnly && !wishlistDoctorIds.has(doc.id)) {
      return false;
    }
    const matchesSpecialty = !selectedSpecialty || doc.specialty === selectedSpecialty;
    const q = activeSearchQuery.trim().toLowerCase();
    const name = (doc.name || '').toLowerCase();
    const spec = (doc.specialty || '').toLowerCase();
    const creds = (doc.credentials || '').toLowerCase();
    const matchesSearch = !q || name.includes(q) || spec.includes(q) || creds.includes(q);
    return matchesSpecialty && matchesSearch;
  });

  return (
    <div className={`dp-container${token ? ' with-user-sidebar' : ''}${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      {token && (
        <UserSidebar
          activeItem="doctors"
          sidebarCollapsed={sidebarCollapsed}
          setSidebarCollapsed={setSidebarCollapsed}
          onBookClick={() => {
            setBookDoctorId(null);
            setIsBookModalOpen(true);
          }}
        />
      )}

      {/* Public Navigation - Only for unauthenticated visitors */}
      {!token && (
        <nav className="dp-navbar">
          <Link to="/" className="nav-logo">
            <img src="/img/logo.jpeg" alt="MediPulse Logo" />
            <span className="nav-logo-text">MediPulse</span>
          </Link>
          <div className="nav-links">
            <Link to="/" className="nav-link">Home</Link>
            <Link to="/about" className="nav-link">About</Link>
            <Link to="/doctors" className="nav-link active">Doctor</Link>
            <Link to="/pharmacy" className="nav-link">Pharmacy</Link>
            <Link to="/contact" className="nav-link">Contact</Link>
          </div>
          <div className="nav-actions">
            <button className="btn-outline" onClick={() => setIsSignupModalOpen(true)}>
              Signup
            </button>
            <button className="btn-primary-nav" onClick={() => setIsRoleModalOpen(true)}>
              Login
            </button>
            <MobileNavMenu
              onOpenLogin={() => setIsRoleModalOpen(true)}
              onOpenSignup={() => setIsSignupModalOpen(true)}
            />
          </div>
        </nav>
      )}

      <div className="dp-content-wrapper">
        <div className="dp-header-row">
          <div>
            <h1 className="dp-page-title">Find the right doctor for you</h1>
            <p className="dp-page-subtitle">Browse through our extensive list of trusted doctors.</p>
          </div>

          <div className="dp-header-right-group">
            {/* Search Doctor Bar with Search Button */}
            <form onSubmit={handleSearchSubmit} className="dp-search-form">
              <div className="dp-search-box-container">
                <Search size={18} className="dp-search-icon" />
                <input
                  type="text"
                  placeholder="Search doctor by name, specialty, or qualification..."
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setActiveSearchQuery(e.target.value);
                  }}
                  className="dp-search-input"
                />
                {searchInput && (
                  <button type="button" className="dp-search-clear-btn" onClick={handleClearSearch} title="Clear search">
                    <X size={16} />
                  </button>
                )}
              </div>
            </form>

            {token && (
              <div className="dp-header-user-bar">
                <Link to="/wishlist" className="dp-header-action-btn" title="My Wishlist">
                  <Heart size={20} className={wishlistDoctorCount > 0 ? 'wishlist-icon-filled' : ''} />
                  {wishlistDoctorCount > 0 && <span className="dp-header-badge">{wishlistDoctorCount}</span>}
                </Link>
                <ProfileDropdown />
              </div>
            )}
          </div>
        </div>

        <div className="dp-main-layout">
          {/* Left Sidebar: Specializations */}
          <aside className="dp-sidebar">
            <ul className="dp-specialty-list">
              <li
                className={`dp-specialty-item ${selectedSpecialty === '' && !showWishlistOnly ? 'active' : ''}`}
                onClick={() => {
                  setSelectedSpecialty('');
                  setShowWishlistOnly(false);
                }}
              >
                <span className="dp-rail-icon">
                  <LayoutGrid size={17} />
                </span>
                <span className="dp-rail-label dp-label-desktop">All Specializations</span>
                <span className="dp-rail-label dp-label-mobile">All</span>
              </li>
              {specializations.map((spec, idx) => (
                <li
                  key={idx}
                  className={`dp-specialty-item ${selectedSpecialty === spec && !showWishlistOnly ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedSpecialty(spec);
                    setShowWishlistOnly(false);
                  }}
                  title={spec}
                >
                  <span className="dp-rail-icon">
                    <Stethoscope size={17} />
                  </span>
                  <span className="dp-rail-label">{spec}</span>
                </li>
              ))}

              {token && (
                <li
                  className={`dp-specialty-item dp-specialty-item-wishlist ${showWishlistOnly ? 'active' : ''}`}
                  onClick={() => {
                    setShowWishlistOnly(!showWishlistOnly);
                    setSelectedSpecialty('');
                  }}
                  title="Filter to only wishlisted doctors"
                >
                  <span className="dp-rail-icon wishlist">
                    <Heart size={16} fill="#e11d48" color="#e11d48" />
                  </span>
                  <span className="dp-desktop-wishlist-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Heart size={16} fill="#e11d48" color="#e11d48" /> My Wishlist
                  </span>
                  <span className="dp-rail-label dp-label-mobile">Wishlist</span>
                  <span className="dp-wishlist-count-pill">{wishlistDoctorCount}</span>
                </li>
              )}
            </ul>
          </aside>

          {/* Right Content: Doctors Grid */}
          <main className="dp-doctors-grid">
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem', gridColumn: '1 / -1' }}>
                <Loader2 size={32} className="spin" style={{ animation: 'spin 1s linear infinite', color: 'var(--primary-color)' }} />
              </div>
            ) : filteredDoctors.length > 0 ? (
              filteredDoctors.map(doctor => {
                const isWishlisted = wishlistDoctorIds.has(doctor.id);
                return (
                <div key={doctor.id} className="dp-doctor-card">
                  <div className="dp-doctor-image-wrapper">
                    <button
                      type="button"
                      className={`dp-wishlist-btn ${isWishlisted ? 'active' : ''}`}
                      onClick={(e) => handleToggleDoctorWishlist(doctor.id, e)}
                      title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                      aria-label={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
                    >
                      <Heart
                        size={18}
                        fill={isWishlisted ? '#e11d48' : 'none'}
                        color={isWishlisted ? '#e11d48' : '#64748b'}
                      />
                    </button>
                    <img 
                      src={doctor.image} 
                      alt={doctor.name} 
                      className="dp-doctor-image" 
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=0d9488&color=fff&size=400&font-size=0.33`;
                      }}
                    />
                  </div>
                  <div className="dp-doctor-info">
                    <span className="dp-specialty-tag">{doctor.specialty}</span>
                    <h3 className="dp-doctor-name">{doctor.name}</h3>
                    <p className="dp-doctor-credentials">{doctor.credentials}</p>
                    
                    <div className="dp-doctor-stats">
                      <div className="dp-stat"><Star size={14} className="dp-stat-icon" /> {doctor.experience}</div>
                      <div className="dp-stat"><Clock size={14} className="dp-stat-icon" /> {doctor.hours}</div>
                      <div className="dp-stat"><Users size={14} className="dp-stat-icon" /> {doctor.patients}</div>
                    </div>
                    
                    <button className="dp-book-btn" onClick={() => handleBookAppointment(doctor.id)}>Book appointment</button>
                  </div>
                </div>
                );
              })
            ) : (
              <div className="dp-no-doctors">
                {showWishlistOnly ? (
                  <>
                    <Heart size={44} color="#e11d48" style={{ marginBottom: '12px' }} />
                    <p>No doctors in your wishlist yet.</p>
                    <button className="dp-reset-btn" onClick={() => setShowWishlistOnly(false)}>Browse All Doctors</button>
                  </>
                ) : (
                  <>
                    <p>No doctors found for this specialization.</p>
                    <button className="dp-reset-btn" onClick={() => { setSelectedSpecialty(''); setShowWishlistOnly(false); }}>View All Doctors</button>
                  </>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      <RoleSelectionModal 
        isOpen={isRoleModalOpen} 
        onClose={() => setIsRoleModalOpen(false)} 
      />

      <BookAppointmentModal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        preselectedDoctorId={bookDoctorId}
        onSuccess={(bookedDocId) => {
          const targetId = bookedDocId || bookDoctorId;
          if (targetId && wishlistDoctorIds.has(targetId)) {
            setWishlistDoctorIds(prev => {
              const next = new Set(prev);
              next.delete(targetId);
              return next;
            });
            setWishlistDoctorCount(c => Math.max(0, c - 1));
          }
        }}
      />

      <SignupModal
        isOpen={isSignupModalOpen}
        onClose={() => setIsSignupModalOpen(false)}
      />

      <Footer />
    </div>
  );
};

export default DoctorsPage;
