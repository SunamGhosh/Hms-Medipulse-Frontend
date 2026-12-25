import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Package, CheckCircle2, Clock, Truck, XCircle, ShoppingBag, ChevronRight, Headphones, RotateCcw, User, CreditCard, MapPin, X, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import ProfileDropdown from '../components/ProfileDropdown';
import AccountSidebar from '../components/AccountSidebar';
import OrderListCard from '../components/OrderListCard';
import OrderDetailsView from '../components/OrderDetailsView';
import { confirmAction } from '../components/ConfirmModal';
import API_BASE_URL from '../config/api';
import './MyOrders.css';

const STATUS_CONFIG = {
  paid:             { label: 'Order Placed',     icon: CheckCircle2, color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0', step: 1 },
  packed:           { label: 'Packed',           icon: CheckCircle2, color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4', step: 2 },
  processing:       { label: 'Packed',           icon: Clock,        color: '#d97706', bg: '#fffbeb', border: '#fde68a', step: 2 },
  shipped:          { label: 'Shipped',          icon: Truck,        color: '#8b5cf6', bg: '#f5f3ff', border: '#ddd6fe', step: 3 },
  in_transit:       { label: 'Proceed Further',  icon: Truck,        color: '#6d28d9', bg: '#f5f3ff', border: '#c4b5fd', step: 4 },
  out_for_delivery: { label: 'Out for Delivery', icon: Truck,        color: '#ec4899', bg: '#fdf2f8', border: '#fbcfe8', step: 5 },
  delivered:        { label: 'Delivered',        icon: CheckCircle2, color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', step: 6 },
  cancelled:        { label: 'Cancelled',        icon: XCircle,      color: '#dc2626', bg: '#fef2f2', border: '#fecaca', step: 0 },
  pending:          { label: 'Pending',          icon: Clock,        color: '#64748b', bg: '#f8fafc', border: '#e2e8f0', step: 0 },
};

const TRACKING_STEPS = ['paid', 'packed', 'shipped', 'in_transit', 'out_for_delivery', 'delivered'];

const getStatusColorClass = (statusStr) => {
  if (statusStr === 'cancelled') return 'red';
  if (statusStr === 'delivered') return 'blue';
  return 'green';
};

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrderTarget, setSelectedOrderTarget] = useState(null);
  const [trackingModalItem, setTrackingModalItem] = useState(null);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('userToken');

  const handleTrackItem = (flatItem) => {
    setTrackingModalItem(flatItem);
    setIsTrackingModalOpen(true);
  };

  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    fetchOrders();
    fetchUserProfile();
    const pollInterval = setInterval(() => {
      fetchOrders(true);
    }, 5000);
    return () => clearInterval(pollInterval);
  }, [navigate, token]);

  useEffect(() => {
    const handleOrderStatusUpdated = (e) => {
      const { orderId, status } = e.detail;
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
    };
    window.addEventListener('order-status-updated', handleOrderStatusUpdated);
    return () => window.removeEventListener('order-status-updated', handleOrderStatusUpdated);
  }, []);

  const fetchUserProfile = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.user) setUserProfile(data.user);
    } catch { /* silent fallback */ }
  };

  const fetchOrders = async (silent = false) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/my-orders`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setOrders(data.orders || []);
    } catch (err) {
      console.error('Error fetching orders:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    const confirmed = await confirmAction({
      title: 'Cancel Order',
      message: 'Are you sure you want to cancel this order?',
      confirmText: 'Yes, Cancel Order',
      cancelText: 'Keep Order',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/update-order-status/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'cancelled' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Order cancelled successfully!');
        setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status: 'cancelled' } : o));
      } else {
        toast.error(data.message || 'Failed to cancel order');
      }
    } catch (err) {
      console.error('Error cancelling order:', err);
      toast.error('Network error. Failed to cancel order.');
    }
  };

  const handleNeedHelp = (order, item) => {
    window.dispatchEvent(new CustomEvent('open-chatbot-help', {
      detail: { order, item }
    }));
  };

  const handleOrderUpdated = (updatedOrder) => {
    setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o));
  };

  if (loading) return <div className="mo-loading">Loading your orders...</div>;

  const selectedOrder = selectedOrderTarget
    ? orders.find(o => o._id === selectedOrderTarget.orderId)
    : null;

  return (
    <div className="mo-page">
      {/* Navbar */}
      <nav className="mo-navbar">
        <button
          className="mo-nav-back"
          onClick={() => (selectedOrder ? setSelectedOrderTarget(null) : navigate('/pharmacy'))}
        >
          <ArrowLeft size={18} /> {selectedOrder ? 'Order Details' : 'My Orders'}
        </button>
        <span className="mo-nav-count">
          {!selectedOrder && orders.length > 0 ? `${orders.length} order${orders.length > 1 ? 's' : ''}` : ''}
        </span>
        <ProfileDropdown />
      </nav>

      {/* Main Body */}
      <div className="mo-layout-wrapper">
        {/* Left Sidebar */}
        <AccountSidebar activeItem="orders" />

        {/* Right Content */}
        <div className="mo-right-content">
          {orders.length === 0 ? (
            <div className="mo-empty">
              <ShoppingBag size={60} color="#cbd5e1" />
              <h2>No orders yet</h2>
              <p>You haven't placed any orders. Browse our pharmacy and get your medicines delivered!</p>
              <Link to="/pharmacy" className="mo-shop-btn">Shop Now</Link>
            </div>
          ) : selectedOrder ? (
            <OrderDetailsView
              order={selectedOrder}
              itemIndex={selectedOrderTarget.itemIndex}
              token={token}
              userProfile={userProfile}
              onBack={() => setSelectedOrderTarget(null)}
              onSelectItemIndex={(idx) =>
                setSelectedOrderTarget(prev => (prev ? { ...prev, itemIndex: idx } : null))
              }
              onOrderUpdated={handleOrderUpdated}
              onTrackOrder={handleTrackItem}
              onCancelOrder={handleCancelOrder}
              onNeedHelp={handleNeedHelp}
            />
          ) : (
            <div className="mo-single-col-body">
              {orders.map((order) => (
                <OrderListCard
                  key={order._id}
                  order={order}
                  token={token}
                  onOpenDetails={(orderId, itemIndex) => setSelectedOrderTarget({ orderId, itemIndex })}
                  onOrderUpdated={handleOrderUpdated}
                  onTrackOrder={handleTrackItem}
                  onCancelOrder={handleCancelOrder}
                  onNeedHelp={handleNeedHelp}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Tracking Modal */}
      <TrackingModal
        isOpen={isTrackingModalOpen}
        onClose={() => setIsTrackingModalOpen(false)}
        flatItem={
          trackingModalItem
            ? {
                ...trackingModalItem,
                ...(orders.find((o) => o._id === (trackingModalItem.orderId || trackingModalItem._id)) || {}),
                orderId: trackingModalItem.orderId || trackingModalItem._id,
              }
            : null
        }
        STATUS_CONFIG={STATUS_CONFIG}
        TRACKING_STEPS={TRACKING_STEPS}
      />
    </div>
  );
};

const STEP_HINTS = {
  paid: 'Order placed & awaiting Pharmacist approval',
  packed: 'Pharmacist verified stock & packed',
  shipped: 'Dispatched via Delivery Partner',
  in_transit: 'In Transit checkpoint reached',
  out_for_delivery: 'Reached delivery city — OTP sent',
  delivered: 'Delivered (OTP Verified)',
};

// Vertical timeline tracking modal component
const TrackingModal = ({ isOpen, onClose, flatItem, STATUS_CONFIG, TRACKING_STEPS }) => {
  if (!isOpen || !flatItem) return null;

  const { orderId, status: orderStatus, placed_at } = flatItem;
  const statusCfg = STATUS_CONFIG[orderStatus] || STATUS_CONFIG.pending;

  const stepVal = statusCfg?.step > 0 ? statusCfg.step : 1;
  const isCancelled = orderStatus === 'cancelled';
  const progressPercent = stepVal <= 1 ? 0 : Math.min(100, (stepVal - 1) * 20);

  const getStepTime = (stepKey) => {
    if (stepKey === 'paid') return placed_at;
    if (stepKey === 'packed') return flatItem.tracking?.packed_at || flatItem.tracking?.processing_at;
    if (stepKey === 'shipped') return flatItem.tracking?.shipped_at;
    if (stepKey === 'in_transit') return flatItem.tracking?.in_transit_at;
    if (stepKey === 'out_for_delivery') return flatItem.tracking?.out_for_delivery_at;
    if (stepKey === 'delivered') return flatItem.tracking?.delivered_at;
    return null;
  };

  const getStepPlace = (stepKey) => {
    if (stepKey === 'shipped') return flatItem.tracking?.shipped_place || '';
    if (stepKey === 'in_transit') return flatItem.tracking?.in_transit_place || '';
    if (stepKey === 'out_for_delivery') return flatItem.tracking?.out_for_delivery_place || '';
    // Delivered explicitly does NOT display a place
    return '';
  };

  const transitStops = Array.isArray(flatItem.tracking?.transit_history)
    ? flatItem.tracking.transit_history.filter((t) => t.stage === 'in_transit' && t.place)
    : [];

  return (
    <div className="mo-track-modal-overlay" onClick={onClose}>
      <div className="mo-track-modal" onClick={(e) => e.stopPropagation()}>
        <div className="mo-track-modal-header">
          <h3 className="mo-track-modal-title">Track Shipment</h3>
          <button className="mo-track-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <div className="mo-track-modal-body">
          {/* Order Details Header */}
          <div style={{ marginBottom: '20px', borderBottom: '1px solid #f1f5f9', paddingBottom: '12px' }}>
            <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 700 }}>ORDER ID</div>
            <div style={{ fontSize: '15px', color: '#1e293b', fontWeight: 800, textTransform: 'uppercase' }}>#{orderId.toUpperCase()}</div>
            <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              Placed on {new Date(placed_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>

          {/* Animated Horizontal Truck Track */}
          {!isCancelled && (
            <div className="mo-horizontal-track-container">
              <div className="mo-horizontal-track-road">
                <div className="mo-horizontal-track-progress" style={{ width: `${progressPercent}%` }}></div>
                <div className="mo-horizontal-track-dashed"></div>
                
                {/* Animated Truck */}
                <div
                  className={`mo-horizontal-truck-wrapper ${orderStatus === 'delivered' ? 'delivered' : 'driving'}`}
                  style={{ left: `calc(${progressPercent}% - 27px)` }}
                >
                  {/* SVG Delivery Truck representing the orange truck */}
                  <svg width="55" height="36" viewBox="0 0 90 60" fill="none" xmlns="http://www.w3.org/2000/svg">
                    {/* Undercarriage / Chassis */}
                    <rect x="10" y="38" width="70" height="4" rx="2" fill="#E45B24" />
                    <rect x="25" y="42" width="12" height="6" fill="#334155" />

                    {/* Yellow/Golden Cargo Box */}
                    <rect x="5" y="10" width="45" height="28" rx="2" fill="#FCD34D" stroke="#FBBF24" strokeWidth="1.5" />
                    {/* Cargo Text: DELIVERY */}
                    <text x="27" y="28" fontFamily="system-ui, -apple-system, sans-serif" fontWeight="900" fontSize="8.5" fill="#FFFFFF" textAnchor="middle" letterSpacing="0.5">DELIVERY</text>

                    {/* Orange Cab with window */}
                    <path d="M50 10H66C68 10 72 17 74 25H79C80 25 80 38 78 38H50V10Z" fill="#F97316" />
                    <path d="M53 13H57L68 27H53Z" fill="#334155" />
                    <path d="M60 13H63L69 25H66Z" fill="#ffffff" opacity="0.3" />

                    {/* Bumper and light */}
                    <rect x="78" y="34" width="2" height="4" rx="0.5" fill="#1E293B" />
                    <rect x="76" y="35" width="2" height="2" fill="#FDE047" />

                    {/* Wheels */}
                    <circle cx="20" cy="42" r="8" fill="#1E293B" />
                    <circle cx="20" cy="42" r="5" fill="#475569" />
                    <circle cx="20" cy="42" r="2.5" fill="#FFFFFF" />

                    <circle cx="62" cy="42" r="8" fill="#1E293B" />
                    <circle cx="62" cy="42" r="5" fill="#475569" />
                    <circle cx="62" cy="42" r="2.5" fill="#FFFFFF" />
                  </svg>
                  <div className="mo-truck-exhaust-smoke"></div>
                </div>

                {/* Milestones */}
                {[1, 2, 3, 4, 5, 6].map((sIndex) => {
                  const isPassed = stepVal >= sIndex;
                  const isCurrent = stepVal === sIndex;
                  return (
                    <div 
                      key={sIndex} 
                      className={`mo-horizontal-milestone ${isPassed ? 'passed' : ''} ${isCurrent ? 'current' : ''}`}
                      style={{ left: `${(sIndex - 1) * 20}%` }}
                    >
                      <div className="mo-milestone-dot"></div>
                    </div>
                  );
                })}
              </div>
              
              {/* Step Labels under milestones */}
              <div className="mo-horizontal-track-labels">
                <span>Placed</span>
                <span>Packed</span>
                <span>Shipped</span>
                <span>Transit</span>
                <span>On Way</span>
                <span>Delivered</span>
              </div>
            </div>
          )}

          {/* Vertical Stepper */}
          <div className="mo-vertical-timeline">
            {TRACKING_STEPS.map((stepKey, i) => {
              const stepConfig = STATUS_CONFIG[stepKey];
              const isStepCompleted = statusCfg.step >= stepConfig.step;
              const isStepCurrent = statusCfg.step === stepConfig.step;
              
              const stepTime = getStepTime(stepKey);
              const stepPlace = getStepPlace(stepKey);
              const timeText = stepTime
                ? new Date(stepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '';

              const nextStepKey = TRACKING_STEPS[i + 1];
              const isLineFilled = nextStepKey && statusCfg.step >= STATUS_CONFIG[nextStepKey].step;

              return (
                <div className={`mo-vertical-step ${isStepCompleted ? 'completed' : ''} ${isStepCurrent ? 'current' : ''}`} key={stepKey}>
                  <div className="mo-vertical-line-wrapper">
                    <div className="mo-vertical-dot">
                      {isStepCompleted ? <Check size={12} strokeWidth={4} /> : <div className="mo-vertical-dot-inner"></div>}
                    </div>
                    <div className={`mo-vertical-line ${isLineFilled ? 'filled' : ''}`}></div>
                  </div>
                  <div className="mo-vertical-text-wrapper">
                    <span className="mo-vertical-label">
                      {stepConfig.label}
                      {stepKey !== 'delivered' && stepPlace ? ` — ${stepPlace}` : ''}
                    </span>
                    <span className="mo-vertical-desc">
                      {STEP_HINTS[stepKey] ? `${STEP_HINTS[stepKey]} • ` : ''}
                      {isStepCurrent && `In Progress — `}
                      {timeText || (isStepCompleted ? 'Completed' : 'Pending')}
                    </span>
                    {stepKey === 'in_transit' && transitStops.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                        {transitStops.map((stop, idx) => (
                          <span
                            key={idx}
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              background: '#f5f3ff',
                              color: '#6d28d9',
                              border: '1px solid #ddd6fe',
                              padding: '2px 8px',
                              borderRadius: 9999
                            }}
                          >
                            {stop.place} • {new Date(stop.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Meesho/Myntra Style Delivery Partner & Doorstep Security PIN */}
          {flatItem.status === 'out_for_delivery' && flatItem.delivery_otp && (
            <div style={{
              marginBottom: 14,
              padding: '12px 14px',
              borderRadius: 10,
              background: '#f0fdfa',
              border: '1.5px solid #5eead4',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap'
            }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: '#0f766e' }}>
                  Share Delivery PIN at Doorstep
                </div>
                <div style={{ fontSize: 11.5, color: '#065f46' }}>
                  Verify handover with this 6-digit code
                </div>
              </div>
              <span style={{
                fontFamily: 'monospace',
                fontSize: 18,
                fontWeight: 900,
                letterSpacing: 3,
                background: '#ffffff',
                padding: '4px 12px',
                borderRadius: 8,
                border: '1px solid #99f6e4',
                color: '#0f172a'
              }}>
                {flatItem.delivery_otp}
              </span>
            </div>
          )}

          {flatItem.delivery_partner && (
            <div style={{
              marginBottom: 14,
              padding: '10px 14px',
              borderRadius: 8,
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 13
            }}>
              <div>
                <strong style={{ color: '#0f172a' }}>Delivery Partner:</strong>{' '}
                <span>{flatItem.delivery_partner.first_name} {flatItem.delivery_partner.last_name}</span>
              </div>
              {flatItem.delivery_partner.phone && (
                <a
                  href={`tel:${flatItem.delivery_partner.phone}`}
                  style={{ color: '#0d9488', fontWeight: 700, textDecoration: 'none' }}
                >
                  Call {flatItem.delivery_partner.phone}
                </a>
              )}
            </div>
          )}

          {/* Address Box */}
          {flatItem.delivery_address && (
            <div className="mo-delivery-address" style={{ marginTop: '0', marginBottom: '16px', background: '#f8fafc' }}>
              <strong>Delivery Address:</strong>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#475569', lineHeight: '1.4' }}>
                {flatItem.delivery_address.street}, {flatItem.delivery_address.city}, {flatItem.delivery_address.state} {flatItem.delivery_address.zip_code}
              </p>
            </div>
          )}

          {/* Payment Status Box */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontSize: 13,
            padding: '10px 14px',
            background: (flatItem.payment_mode === 'COD' && flatItem.payment_status !== 'paid') ? '#fff7ed' : '#f0fdf4',
            borderRadius: 8,
            border: `1px solid ${(flatItem.payment_mode === 'COD' && flatItem.payment_status !== 'paid') ? '#fed7aa' : '#bbf7d0'}`
          }}>
            <div>
              <span style={{ color: '#475569', fontWeight: 500 }}>Mode: </span>
              <strong style={{ color: '#0f172a' }}>{flatItem.payment_mode || 'UPI'}</strong>
            </div>
            <div>
              <span style={{ color: '#475569', fontWeight: 500 }}>Status: </span>
              <span style={{
                padding: '2px 8px',
                borderRadius: 10,
                fontSize: 11,
                fontWeight: 700,
                background: (flatItem.payment_status === 'paid' || flatItem.payment_mode === 'UPI') ? '#16a34a' : '#f97316',
                color: '#ffffff'
              }}>
                {(flatItem.payment_status === 'paid' || flatItem.payment_mode === 'UPI') ? 'Done' : 'Pending'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyOrders;
