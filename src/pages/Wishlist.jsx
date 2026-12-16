import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Heart, 
  ShoppingCart, 
  Trash2, 
  ArrowLeft, 
  ShoppingBag, 
  Check, 
  Loader2,
  Stethoscope,
  Pill,
  Clock,
  Star,
  CalendarCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import UserSidebar from '../components/UserSidebar';
import BookAppointmentModal from '../components/BookAppointmentModal';
import './Wishlist.css';

const API = import.meta.env.VITE_URL || 'http://localhost:5000';

const Wishlist = () => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [doctorWishlist, setDoctorWishlist] = useState([]);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'doctors' | 'medicines'
  const [loading, setLoading] = useState(true);
  const [cartTotalItems, setCartTotalItems] = useState(0);
  const [cartItemMap, setCartItemMap] = useState({});
  const [addingToCartId, setAddingToCartId] = useState(null);
  const [movingAllLoading, setMovingAllLoading] = useState(false);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [bookDoctorId, setBookDoctorId] = useState(null);

  const token = localStorage.getItem('userToken');
  const navigate = useNavigate();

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

  useEffect(() => {
    if (!token) {
      toast.error('Please login to view your wishlist');
      navigate('/login');
      return;
    }
    fetchWishlist();
    fetchCart();
  }, [token]);

  const fetchWishlist = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/wishlist`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setWishlistItems(data.wishlist || []);
        setDoctorWishlist(data.doctor_wishlist || []);
      } else {
        toast.error(data.message || 'Failed to fetch wishlist');
      }
    } catch (err) {
      console.error('Error fetching wishlist:', err);
      toast.error('Failed to load wishlist');
    } finally {
      setLoading(false);
    }
  };

  const fetchCart = async () => {
    try {
      const res = await fetch(`${API}/cart`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.cart) {
        setCartTotalItems(data.total_items || 0);
        const map = {};
        data.cart.forEach(item => {
          map[item.medicine_id] = item.quantity;
        });
        setCartItemMap(map);
      }
    } catch (err) {
      console.error('Error fetching cart:', err);
    }
  };

  const handleRemoveItem = async (medicineId) => {
    try {
      // Optimistic update
      setWishlistItems(prev => prev.filter(item => item.medicine_id !== medicineId));

      const res = await fetch(`${API}/wishlist/remove/${medicineId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Removed from wishlist');
      } else {
        fetchWishlist();
        toast.error(data.message || 'Failed to remove item');
      }
    } catch (err) {
      console.error('Error removing item:', err);
      fetchWishlist();
      toast.error('Failed to remove item');
    }
  };

  const handleRemoveDoctor = async (doctorId) => {
    try {
      setDoctorWishlist(prev => prev.filter(item => item.doctor_id !== doctorId));

      const res = await fetch(`${API}/wishlist/doctor/remove/${doctorId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Doctor removed from wishlist');
      } else {
        fetchWishlist();
        toast.error(data.message || 'Failed to remove doctor');
      }
    } catch (err) {
      console.error('Error removing doctor:', err);
      fetchWishlist();
      toast.error('Failed to remove doctor');
    }
  };

  const handleClearWishlist = async () => {
    if (wishlistItems.length === 0 && doctorWishlist.length === 0) return;
    if (!window.confirm('Are you sure you want to clear your entire wishlist?')) return;

    try {
      setWishlistItems([]);
      setDoctorWishlist([]);
      const res = await fetch(`${API}/wishlist/clear`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Wishlist cleared');
      } else {
        fetchWishlist();
        toast.error(data.message || 'Failed to clear wishlist');
      }
    } catch (err) {
      console.error('Error clearing wishlist:', err);
      fetchWishlist();
      toast.error('Failed to clear wishlist');
    }
  };

  const handleAddToCart = async (medicineId) => {
    setAddingToCartId(medicineId);
    try {
      const res = await fetch(`${API}/cart/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ medicine_id: medicineId, quantity: 1 })
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Added to cart!');
        fetchCart();
      } else {
        toast.error(data.message || 'Failed to add to cart');
      }
    } catch (err) {
      console.error('Error adding to cart:', err);
      toast.error('Error adding to cart');
    } finally {
      setAddingToCartId(null);
    }
  };

  const handleMoveAllToCart = async () => {
    const inStockItems = wishlistItems.filter(
      item => item.medicine && item.medicine.stock_available > 0
    );

    if (inStockItems.length === 0) {
      toast.error('No in-stock items to add');
      return;
    }

    setMovingAllLoading(true);
    let addedCount = 0;

    for (const item of inStockItems) {
      try {
        const res = await fetch(`${API}/cart/add`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ medicine_id: item.medicine_id, quantity: 1 })
        });
        const data = await res.json();
        if (data.success) addedCount++;
      } catch (e) {
        // continue with other items
      }
    }

    setMovingAllLoading(false);
    fetchCart();
    if (addedCount > 0) {
      toast.success(`Added ${addedCount} items to your cart!`);
    } else {
      toast.error('Could not add items to cart.');
    }
  };

  const totalWishlistCount = wishlistItems.length + doctorWishlist.length;
  const showDoctors = (activeTab === 'all' || activeTab === 'doctors') && doctorWishlist.length > 0;
  const showMedicines = (activeTab === 'all' || activeTab === 'medicines') && wishlistItems.length > 0;

  return (
    <div className={`wl-container with-user-sidebar${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <UserSidebar
        activeItem="wishlist"
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        onBookClick={() => {
          setBookDoctorId(null);
          setIsBookModalOpen(true);
        }}
      />

      {/* Main Content */}
      <div className="wl-content-wrapper">
        <div className="wl-header-bar">
          <div>
            <div className="wl-breadcrumb">
              <Link to="/doctors" className="wl-breadcrumb-link">
                <ArrowLeft size={16} /> Back to Doctors
              </Link>
              <span className="wl-breadcrumb-sep">•</span>
              <Link to="/pharmacy" className="wl-breadcrumb-link">
                Back to Pharmacy
              </Link>
            </div>
            <div className="wl-title-row">
              <h1 className="wl-page-title">My Wishlist</h1>
              <span className="wl-badge-counter">
                {totalWishlistCount} {totalWishlistCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <p className="wl-page-subtitle">Your saved doctors and medicines</p>
          </div>

          {totalWishlistCount > 0 && (
            <div className="wl-actions-top">
              <button 
                className="wl-btn-clear" 
                onClick={handleClearWishlist}
                title="Clear all wishlist items"
              >
                <Trash2 size={16} /> Clear Wishlist
              </button>
              {wishlistItems.length > 0 && (
                <button 
                  className="wl-btn-move-all" 
                  onClick={handleMoveAllToCart}
                  disabled={movingAllLoading}
                >
                  {movingAllLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Adding to Cart...
                    </>
                  ) : (
                    <>
                      <ShoppingCart size={16} /> Add All Medicines to Cart
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>

        {!loading && totalWishlistCount > 0 && (
          <div className="wl-tabs-row">
            <button
              type="button"
              className={`wl-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All ({totalWishlistCount})
            </button>
            <button
              type="button"
              className={`wl-tab-btn ${activeTab === 'doctors' ? 'active' : ''}`}
              onClick={() => setActiveTab('doctors')}
            >
              <Stethoscope size={15} /> Doctors ({doctorWishlist.length})
            </button>
            <button
              type="button"
              className={`wl-tab-btn ${activeTab === 'medicines' ? 'active' : ''}`}
              onClick={() => setActiveTab('medicines')}
            >
              <Pill size={15} /> Medicines ({wishlistItems.length})
            </button>
          </div>
        )}

        {loading ? (
          <div className="wl-loading-box">
            <Loader2 size={36} className="animate-spin text-rose-500" />
            <p>Loading your wishlist...</p>
          </div>
        ) : totalWishlistCount > 0 ? (
          <div className="wl-sections-stack">
            {showDoctors && (
              <section className="wl-section">
                <div className="wl-section-head">
                  <Stethoscope size={18} color="#0d9488" />
                  <h2>Wishlisted Doctors ({doctorWishlist.length})</h2>
                </div>
                <div className="wl-grid">
                  {doctorWishlist.map((item) => {
                    const doc = item.doctor;
                    if (!doc) return null;
                    const docName = `Dr. ${doc.first_name} ${doc.last_name}`;
                    const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(doc.first_name)}+${encodeURIComponent(doc.last_name)}&background=0d9488&color=fff&size=400&font-size=0.33`;
                    const docImg = (doc.profile_img && !doc.profile_img.includes('placeholder')) ? doc.profile_img : avatarFallback;

                    return (
                      <div key={item.doctor_id} className="wl-card wl-doctor-card">
                        <div className="wl-card-image-box wl-doctor-image-box">
                          <button
                            className="wl-remove-btn"
                            onClick={() => handleRemoveDoctor(doc._id)}
                            title="Remove doctor from wishlist"
                            aria-label="Remove doctor"
                          >
                            <Trash2 size={17} />
                          </button>
                          <img
                            src={docImg}
                            alt={docName}
                            className="wl-card-image wl-doctor-image"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = avatarFallback;
                            }}
                          />
                        </div>

                        <div className="wl-card-details">
                          <div className="wl-card-meta">
                            <span className="wl-doctor-specialty">{doc.specialization}</span>
                            {doc.consult_mode && (
                              <span className="wl-doctor-mode">{doc.consult_mode}</span>
                            )}
                          </div>

                          <h3 className="wl-card-title">{docName}</h3>
                          {doc.qualification && (
                            <p className="wl-card-generic">{doc.qualification}</p>
                          )}

                          <div className="wl-card-specs">
                            <span><Star size={13} style={{ verticalAlign: 'text-bottom', color: '#0d9488' }} /> {doc.experience_year}y exp</span>
                            <span>• <Clock size={13} style={{ verticalAlign: 'text-bottom', color: '#0d9488' }} /> {doc.work_time_start}-{doc.work_time_end}</span>
                          </div>

                          <div className="wl-card-footer">
                            <div className="wl-card-price">
                              ₹{doc.consult_fee}
                            </div>

                            <div className="wl-card-actions">
                              <button
                                className="wl-btn-book-doc"
                                onClick={() => {
                                  setBookDoctorId(doc._id);
                                  setIsBookModalOpen(true);
                                }}
                              >
                                <CalendarCheck size={16} /> Book Appointment
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {showMedicines && (
              <section className="wl-section">
                <div className="wl-section-head">
                  <Pill size={18} color="#ea580c" />
                  <h2>Wishlisted Medicines ({wishlistItems.length})</h2>
                </div>
                <div className="wl-grid">
                  {wishlistItems.map((item) => {
                    const med = item.medicine;
                    if (!med) return null;
                    const inStock = (med.stock_available || 0) > 0;
                    const inCartQty = cartItemMap[med._id] || 0;
                    const isAdding = addingToCartId === med._id;

                    return (
                      <div key={item.medicine_id} className="wl-card">
                        <div className="wl-card-image-box">
                          <button 
                            className="wl-remove-btn"
                            onClick={() => handleRemoveItem(med._id)}
                            title="Remove from wishlist"
                            aria-label="Remove item"
                          >
                            <Trash2 size={17} />
                          </button>
                          <img 
                            src={med.medicine_image || '/img/medicine_bottle.png'} 
                            alt={med.medicine_name} 
                            className="wl-card-image"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '/img/medicine_bottle.png';
                            }}
                          />
                        </div>

                        <div className="wl-card-details">
                          <div className="wl-card-meta">
                            <span className="wl-card-category">{med.category}</span>
                            {inStock ? (
                              <span className="wl-stock-badge in-stock">
                                ● In Stock ({med.stock_available})
                              </span>
                            ) : (
                              <span className="wl-stock-badge out-stock">
                                ● Out of Stock
                              </span>
                            )}
                          </div>

                          <h3 className="wl-card-title">{med.medicine_name}</h3>
                          {med.generic_name && (
                            <p className="wl-card-generic">{med.generic_name}</p>
                          )}

                          <div className="wl-card-specs">
                            {med.strength && <span>{med.strength}</span>}
                            {med.unit && <span>• {med.unit}</span>}
                            {med.manufacturer && <span>• {med.manufacturer}</span>}
                          </div>

                          <div className="wl-card-footer">
                            <div className="wl-card-price">
                              ₹{med.price}
                            </div>

                            <div className="wl-card-actions">
                              <button 
                                className={`wl-btn-add-cart ${!inStock ? 'disabled' : ''} ${inCartQty > 0 ? 'in-cart' : ''}`}
                                onClick={() => handleAddToCart(med._id)}
                                disabled={!inStock || isAdding}
                              >
                                {isAdding ? (
                                  <Loader2 size={16} className="animate-spin" />
                                ) : inCartQty > 0 ? (
                                  <>
                                    <Check size={16} /> In Cart ({inCartQty})
                                  </>
                                ) : (
                                  <>
                                    <ShoppingCart size={16} /> Add to Cart
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!showDoctors && !showMedicines && (
              <div className="wl-empty-box">
                <div className="wl-empty-icon-wrap">
                  <Heart size={42} className="wl-empty-heart" />
                </div>
                <h2 className="wl-empty-title">
                  No {activeTab === 'doctors' ? 'doctors' : 'medicines'} in your wishlist
                </h2>
                <p className="wl-empty-desc">
                  {activeTab === 'doctors'
                    ? 'Save your preferred specialists from the Doctors page for quick booking.'
                    : 'Save medicines from the Pharmacy page to buy whenever you need them.'}
                </p>
                <Link to={activeTab === 'doctors' ? '/doctors' : '/pharmacy'} className="wl-btn-explore">
                  {activeTab === 'doctors' ? <><Stethoscope size={18} /> Explore Doctors</> : <><ShoppingBag size={18} /> Explore Pharmacy</>}
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="wl-empty-box">
            <div className="wl-empty-icon-wrap">
              <Heart size={48} className="wl-empty-heart" />
            </div>
            <h2 className="wl-empty-title">Your wishlist is empty</h2>
            <p className="wl-empty-desc">
              Save your favorite doctors and genuine medicines here so you can quickly book appointments or order anytime.
            </p>
            <div className="wl-empty-actions">
              <Link to="/doctors" className="wl-btn-explore wl-btn-explore-doctors">
                <Stethoscope size={18} /> Explore Doctors
              </Link>
              <Link to="/pharmacy" className="wl-btn-explore">
                <ShoppingBag size={18} /> Explore Pharmacy
              </Link>
            </div>
          </div>
        )}
      </div>

      <BookAppointmentModal
        isOpen={isBookModalOpen}
        onClose={() => setIsBookModalOpen(false)}
        preselectedDoctorId={bookDoctorId}
      />
    </div>
  );
};

export default Wishlist;
