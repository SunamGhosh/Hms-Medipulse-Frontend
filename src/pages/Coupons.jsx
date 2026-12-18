import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Tag,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  Copy,
  Check,
  Loader2,
  ArrowRight,
  Gift,
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProfileDropdown from '../components/ProfileDropdown';
import AccountSidebar from '../components/AccountSidebar';
import API_BASE_URL from '../config/api';
import './MyOrders.css';

function formatCouponDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const Coupons = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('userToken');

  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [copiedId, setCopiedId] = useState(null);

  const fetchCoupons = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/coupons`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCoupons(data.coupons || []);
      }
    } catch {
      /* silent */
    } finally {
      if (!silent) setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    fetchCoupons();
    const timer = setInterval(() => fetchCoupons(true), 5000);
    return () => clearInterval(timer);
  }, [navigate, token, fetchCoupons]);

  const handleCopyCode = (coupon) => {
    navigator.clipboard?.writeText(coupon.code);
    setCopiedId(coupon.id);
    toast.success(`Coupon code ${coupon.code} copied!`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredCoupons = coupons.filter((c) => filter === 'all' || c.status === filter);

  return (
    <div className="mo-page">
      <nav className="mo-navbar">
        <button className="mo-nav-back" onClick={() => navigate('/user/dashboard')}>
          <ArrowLeft size={18} /> My Coupons
        </button>
        <span className="mo-nav-count">
          {coupons.filter((c) => c.status === 'active').length} active
        </span>
        <ProfileDropdown />
      </nav>

      <div className="mo-layout-wrapper">
        <AccountSidebar activeItem="coupons" />

        <div className="mo-right-content">
          <div className="mo-addr-header-row" style={{ marginBottom: 16 }}>
            <div>
              <h2 className="mo-addr-title">Coupons &amp; Offers</h2>
              <p className="mo-addr-sub">
                View active period, redemption date, or expiration date of every coupon
              </p>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: 'All' },
                { key: 'active', label: 'Active' },
                { key: 'used', label: 'Used' },
                { key: 'expired', label: 'Expired' },
                { key: 'locked', label: 'Locked' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`mo-coupon-tab${filter === tab.key ? ' active' : ''}`}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 999,
                    border: '1.5px solid',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: filter === tab.key ? '#0d9488' : '#ffffff',
                    color: filter === tab.key ? '#ffffff' : '#334155',
                    borderColor: filter === tab.key ? '#0d9488' : '#cbd5e1',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="mo-addr-empty">
              <Loader2 size={30} className="mo-addr-spin" />
              <p>Loading your coupons…</p>
            </div>
          ) : filteredCoupons.length === 0 ? (
            <div className="mo-addr-empty">
              <Tag size={44} color="#cbd5e1" />
              <h3>No coupons in this category</h3>
              <p>Check other tabs or refer friends to unlock a 10% cart reward.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                gap: 16,
              }}
            >
              {filteredCoupons.map((coupon) => {
                const isActive = coupon.status === 'active';
                const isUsed = coupon.status === 'used';
                const isExpired = coupon.status === 'expired';
                const isLocked = coupon.status === 'locked';

                const statusColors = {
                  active: { bg: '#dcfce7', text: '#15803d', border: '#0d9488' },
                  used: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
                  expired: { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
                  locked: { bg: '#fef3c7', text: '#b45309', border: '#fcd34d' },
                }[coupon.status] || { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' };

                return (
                  <div
                    key={coupon.id}
                    className="mo-item-card"
                    style={{
                      padding: 18,
                      border: `1.5px dashed ${statusColors.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 14,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 10,
                        }}
                      >
                        <span
                          style={{
                            background: '#0d9488',
                            color: '#ffffff',
                            fontSize: 12,
                            fontWeight: 800,
                            padding: '4px 10px',
                            borderRadius: 8,
                          }}
                        >
                          {coupon.discountPercent}% OFF
                        </span>

                        <span
                          style={{
                            background: statusColors.bg,
                            color: statusColors.text,
                            fontSize: 11,
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: 999,
                            textTransform: 'uppercase',
                          }}
                        >
                          {coupon.status}
                        </span>
                      </div>

                      <h3 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>
                        {coupon.title}
                      </h3>
                      <p className="mo-coupon-desc" style={{ margin: '0 0 12px', fontSize: 13.5, color: '#475569' }}>
                        {coupon.description}
                      </p>

                      {/* Code box */}
                      <div
                        className="mo-coupon-code-box"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: '#f8fafc',
                          border: '1.5px solid #cbd5e1',
                          borderRadius: 10,
                          padding: '9px 14px',
                          marginBottom: 12,
                        }}
                      >
                        <code
                          style={{
                            fontWeight: 800,
                            fontSize: 13.5,
                            letterSpacing: '0.06em',
                            color: '#0f766e',
                          }}
                        >
                          {coupon.code}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(coupon)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#0d9488',
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {copiedId === coupon.id ? <Check size={14} /> : <Copy size={14} />}
                          {copiedId === coupon.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>

                      {/* Status, Active Date & Expire / Used Date */}
                      <div
                        className="mo-coupon-meta-box"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                          fontSize: 12.5,
                          color: '#475569',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle2
                            size={14}
                            color={
                              isActive
                                ? '#15803d'
                                : isUsed
                                ? '#1d4ed8'
                                : isExpired
                                ? '#b91c1c'
                                : '#b45309'
                            }
                          />
                          <span>
                            Status:{' '}
                            <strong
                              style={{
                                color: isActive
                                  ? '#15803d'
                                  : isUsed
                                  ? '#1d4ed8'
                                  : isExpired
                                  ? '#b91c1c'
                                  : '#b45309',
                              }}
                            >
                              {isActive
                                ? 'Active (Ready to Use)'
                                : isUsed
                                ? 'Used'
                                : isExpired
                                ? 'Expired'
                                : 'Locked'}
                            </strong>
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <Calendar size={14} color="#0d9488" />
                          <span>
                            Active Date:{' '}
                            <strong>
                              {isLocked
                                ? 'Unlocks when 5 friends join'
                                : formatCouponDate(coupon.activeFrom)}
                            </strong>
                          </span>
                        </div>

                        {isUsed && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              color: '#1d4ed8',
                              fontWeight: 600,
                            }}
                          >
                            <CheckCircle2 size={14} />
                            <span>Used Date: {formatCouponDate(coupon.usedAt)}</span>
                          </div>
                        )}

                        {isExpired && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              color: '#b91c1c',
                              fontWeight: 600,
                            }}
                          >
                            <Clock size={14} />
                            <span>
                              Expire Date: {formatCouponDate(coupon.expiresAt)}
                              {coupon.expiryReason ? ` (${coupon.expiryReason})` : ''}
                            </span>
                          </div>
                        )}

                        {isActive && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              color: '#15803d',
                              fontWeight: 600,
                            }}
                          >
                            <Clock size={14} />
                            <span>
                              Expire Date:{' '}
                              {coupon.isLifetime
                                ? 'Lifetime (valid until 1st order/booking)'
                                : formatCouponDate(coupon.expiresAt)}
                            </span>
                          </div>
                        )}

                        {isLocked && typeof coupon.progressCount === 'number' && (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              color: '#b45309',
                              fontWeight: 600,
                            }}
                          >
                            <Lock size={14} />
                            <span>
                              {coupon.progressCount}/{coupon.targetCount} referrals • Valid 15 days once unlocked
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {(isActive || isLocked) && coupon.actionPath && (
                      <button
                        type="button"
                        className="mo-addr-add-btn"
                        style={{ justifyContent: 'center', width: '100%' }}
                        onClick={() => navigate(coupon.actionPath)}
                      >
                        {isLocked ? <Gift size={14} /> : <Tag size={14} />}
                        <span>{coupon.actionLabel}</span>
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Coupons;
