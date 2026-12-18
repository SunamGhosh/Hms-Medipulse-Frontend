import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Gift,
  Copy,
  Check,
  Users,
  Sparkles,
  ShoppingCart,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProfileDropdown from '../components/ProfileDropdown';
import AccountSidebar from '../components/AccountSidebar';
import API_BASE_URL from '../config/api';
import './MyOrders.css';

const ReferFriend = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('userToken');

  const [referralData, setReferralData] = useState(null);
  const [fallbackCode, setFallbackCode] = useState(() => {
    const saved = localStorage.getItem('userReferralCode');
    if (saved) return saved;
    const rawName = (localStorage.getItem('userName') || 'MEDI')
      .replace(/[^A-Z0-9]/gi, '')
      .toUpperCase()
      .slice(0, 4) || 'MEDI';
    return `${rawName}MP10`;
  });
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchReferralInfo = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/user/referral`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setReferralData(data);
        if (data.referralCode) {
          setFallbackCode(data.referralCode);
          localStorage.setItem('userReferralCode', data.referralCode);
        }
        return;
      }
      // Fallback to /user/profile if /user/referral isn't active yet on server
      const profRes = await fetch(`${API_BASE_URL}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const profData = await profRes.json();
      if (profRes.ok && profData.user) {
        const u = profData.user;
        const derived =
          u.referral_code ||
          `${(u.first_name || 'MEDI').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 4) || 'MEDI'}${String(u._id || '').replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(-4) || '100'}`;
        setFallbackCode(derived);
        localStorage.setItem('userReferralCode', derived);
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
    fetchReferralInfo();
    const timer = setInterval(() => fetchReferralInfo(true), 3000);
    const onFocus = () => fetchReferralInfo(true);
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [navigate, token, fetchReferralInfo]);

  const referralCode = referralData?.referralCode || fallbackCode;

  const handleCopyCode = async () => {
    if (!referralCode) {
      toast.error('Referral code is still loading');
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(referralCode);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = referralCode;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedCode(true);
    toast.success(`Referral code ${referralCode} copied!`);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const count = Number(referralData?.referralCount || 0);
  const currentCycle = count % 5;
  const progressPct = Math.min(100, Math.round((currentCycle / 5) * 100));

  return (
    <div className="mo-page">
      <nav className="mo-navbar">
        <button className="mo-nav-back" onClick={() => navigate('/user/dashboard')}>
          <ArrowLeft size={18} /> Refer a Friend
        </button>
        <span className="mo-nav-count">Earn 10% Cart Discount</span>
        <ProfileDropdown />
      </nav>

      <div className="mo-layout-wrapper">
        <AccountSidebar activeItem="refer" />

        <div className="mo-right-content">
          {loading ? (
            <div className="mo-addr-empty">
              <Loader2 size={30} className="mo-addr-spin" />
              <p>Loading your referral rewards…</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Hero Referral Card */}
              <div
                style={{
                  background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 60%, #14b8a6 100%)',
                  color: '#ffffff',
                  borderRadius: 16,
                  padding: '24px 26px',
                  boxShadow: '0 10px 25px -5px rgba(13, 148, 136, 0.3)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <Gift size={24} />
                  <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>
                    Refer Friends &amp; Earn 10% Cart Discount
                  </h2>
                </div>
                {/* Compact 3-Step Referral Process */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: 10,
                    margin: '12px 0 16px',
                  }}
                >
                  {[
                    { step: '1', title: 'Share Your Code', desc: 'Send your code to friends' },
                    { step: '2', title: 'Friend Joins', desc: 'Gets 5% OFF medicines' },
                    { step: '3', title: '5 Friends Join', desc: 'You get 10% OFF cart' },
                  ].map((item) => (
                    <div
                      key={item.step}
                      style={{
                        background: 'rgba(255,255,255,0.14)',
                        border: '1px solid rgba(255,255,255,0.28)',
                        borderRadius: 10,
                        padding: '10px 12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          background: '#ffffff',
                          color: '#0f766e',
                          fontSize: 12,
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {item.step}
                      </span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 800, lineHeight: 1.2 }}>{item.title}</div>
                        <div style={{ fontSize: 11.5, opacity: 0.9, marginTop: 2 }}>{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Referral Code Box */}
                <div
                  style={{
                    background: 'rgba(255,255,255,0.16)',
                    border: '1.5px dashed rgba(255,255,255,0.55)',
                    borderRadius: 12,
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, opacity: 0.85, letterSpacing: '0.05em' }}>
                      YOUR REFERRAL CODE
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: '0.08em', marginTop: 2 }}>
                      {referralCode || '—'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    disabled={!referralCode}
                    style={{
                      background: '#ffffff',
                      color: '#0f766e',
                      border: 'none',
                      borderRadius: 8,
                      padding: '10px 16px',
                      fontWeight: 800,
                      fontSize: 13,
                      cursor: referralCode ? 'pointer' : 'not-allowed',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
                    }}
                  >
                    {copiedCode ? <Check size={15} /> : <Copy size={15} />}
                    {copiedCode ? 'Copied ✓' : 'Copy Code'}
                  </button>
                </div>
              </div>

              {/* 5-Friend Milestone Progress & Reward Card */}
              <div className="mo-item-card" style={{ padding: 20 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Users size={20} color="#0d9488" />
                    <div>
                      <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 700 }}>
                        5-Friend Milestone Reward (10% Cart Discount)
                      </h3>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#64748b' }}>
                        {count} total friend{count === 1 ? '' : 's'} signed up •{' '}
                        {referralData?.friendsNeededForNextReward || 5} more needed for next 10% cart coupon
                      </p>
                    </div>
                  </div>

                  {(referralData?.rewardsAvailable || 0) > 0 && (
                    <button
                      type="button"
                      className="mo-addr-add-btn"
                      onClick={() => navigate('/cart')}
                    >
                      <ShoppingCart size={15} />
                      Use 10% Cart Reward ({referralData.rewardsAvailable} available)
                    </button>
                  )}
                </div>

                {/* Progress Bar */}
                <div
                  style={{
                    width: '100%',
                    height: 12,
                    background: '#e2e8f0',
                    borderRadius: 999,
                    overflow: 'hidden',
                    marginBottom: 8,
                  }}
                >
                  <div
                    style={{
                      width: `${progressPct}%`,
                      height: '100%',
                      background: 'linear-gradient(90deg, #0d9488, #10b981)',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#475569',
                  }}
                >
                  <span>{currentCycle} / 5 Friends in current cycle</span>
                  <span>
                    Rewards Unlocked: {(referralData?.rewardsAvailable || 0) + (referralData?.rewardsUsed || 0)}
                  </span>
                </div>
              </div>

              {/* Extra Discount Info for Referred User */}
              {referralData?.referralBonusEligible && (
                <div
                  className="mo-item-card"
                  style={{
                    padding: 16,
                    border: '1.5px dashed #0d9488',
                    background: '#f0fdfa',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Sparkles size={20} color="#0d9488" />
                    <div>
                      <strong style={{ fontSize: 14, color: '#0f172a' }}>
                        Your Referral Bonus ({referralData.referralBonusCode || 'REF5'} — 5% OFF All Medicines, One Time) is Active!
                      </strong>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#475569' }}>
                        Created account with code {referralData.referredByCode}. Apply {referralData.referralBonusCode || 'REF5'} on medicines in your cart!
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mo-addr-add-btn"
                    onClick={() => navigate('/cart')}
                  >
                    Go to Cart
                  </button>
                </div>
              )}

              {/* Referred Friends List */}
              <div className="mo-item-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 12px', fontSize: 15, fontWeight: 700 }}>
                  Friends Joined Using Your Code ({referralData?.referredUsers?.length || 0})
                </h3>
                {!referralData?.referredUsers?.length ? (
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                    No friends have joined using your code yet. Share your link above to start earning!
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {referralData.referredUsers.map((friend, i) => (
                      <div
                        key={`${friend.name}-${i}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 12px',
                          borderRadius: 8,
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          fontSize: 13,
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                          <CheckCircle2 size={15} color="#16a34a" />
                          <span>
                            <strong>{friend.name}</strong> created an account using your referral
                          </span>
                        </span>
                        <span style={{ fontSize: 12, color: '#64748b' }}>
                          Joined{' '}
                          {new Date(friend.joinedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReferFriend;
