import React from 'react';
import { Tag, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';

/**
 * Interactive 10% OFF coupon card used in Cart checkout, Appointment booking, and Payment modal.
 */
export const CheckoutCouponCard = ({
  title = 'New User Welcome Offer — 10% OFF',
  subtitle,
  couponCode = 'WELCOME10',
  discountPercent = 10,
  discountAmount = 0,
  applied = false,
  onToggle,
  disabled = false,
}) => {
  return (
    <div
      style={{
        border: `1.5px dashed ${applied ? '#0d9488' : '#f59e0b'}`,
        background: applied
          ? 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 100%)'
          : 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
        borderRadius: 12,
        padding: '12px 14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        marginBottom: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: applied ? '#0d9488' : '#d97706',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {applied ? <CheckCircle2 size={18} /> : <Tag size={18} />}
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{title}</strong>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.04em',
                padding: '2px 8px',
                borderRadius: 999,
                background: '#ffffff',
                color: applied ? '#0f766e' : '#b45309',
                border: `1px solid ${applied ? '#99f6e4' : '#fde68a'}`,
              }}
            >
              {couponCode}
            </span>
          </div>
          <p style={{ margin: '2px 0 0', fontSize: 12, color: '#475569' }}>
            {subtitle ||
              (applied
                ? `Saving ₹${Number(discountAmount || 0).toFixed(2)} (${discountPercent}% OFF)!`
                : `Apply to save ₹${Number(discountAmount || 0).toFixed(2)} (${discountPercent}% OFF)`)}
          </p>
        </div>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={onToggle}
        style={{
          padding: '7px 14px',
          borderRadius: 8,
          border: applied ? '1px solid #0d9488' : 'none',
          background: applied ? '#ffffff' : '#0d9488',
          color: applied ? '#0f766e' : '#ffffff',
          fontSize: 12.5,
          fontWeight: 700,
          cursor: disabled ? 'not-allowed' : 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        {applied ? 'Applied ✓ (Remove)' : `Apply ${discountPercent}% OFF`}
      </button>
    </div>
  );
};

/**
 * Dashboard Welcome Coupon Banner showing first-order and first-appointment 10% OFF offers.
 */
export const WelcomeCouponBanner = ({
  eligibility,
  onOrderClick,
  onBookAppointmentClick,
}) => {
  if (!eligibility || (!eligibility.firstOrderEligible && !eligibility.firstAppointmentEligible && !eligibility.referralBonusEligible)) {
    return null;
  }

  return (
    <section
      style={{
        background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 55%, #14b8a6 100%)',
        borderRadius: 18,
        padding: '18px 22px',
        color: '#ffffff',
        boxShadow: '0 10px 25px -5px rgba(13, 148, 136, 0.28)',
        marginBottom: 20,
        border: '1px solid rgba(255,255,255,0.2)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: 'rgba(255,255,255,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={20} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                Welcome Offer: 10% OFF Discount Coupon
              </h3>
              <span
                style={{
                  background: '#fef3c7',
                  color: '#92400e',
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '2px 10px',
                  borderRadius: 999,
                  letterSpacing: '0.05em',
                }}
              >
                CODE: {eligibility.couponCode || 'WELCOME10'}
              </span>
            </div>
            <p style={{ margin: '2px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>
              Exclusive first-time user discount on your first medicine order and first doctor consultation.
            </p>
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 12,
        }}
      >
        {/* First Order Coupon Pill */}
        <div
          style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px dashed rgba(255,255,255,0.45)',
            borderRadius: 12,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>10% OFF First Order</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
              {eligibility.firstOrderEligible
                ? 'Valid on your first pharmacy order'
                : 'Already redeemed on first order ✓'}
            </div>
          </div>
          {eligibility.firstOrderEligible ? (
            <button
              type="button"
              onClick={onOrderClick}
              style={{
                background: '#ffffff',
                color: '#0f766e',
                border: 'none',
                borderRadius: 8,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
              }}
            >
              Use in Cart <ArrowRight size={13} />
            </button>
          ) : (
            <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.9 }}>Used ✓</span>
          )}
        </div>

        {/* First Appointment Coupon Pill */}
        <div
          style={{
            background: 'rgba(255,255,255,0.14)',
            border: '1px dashed rgba(255,255,255,0.45)',
            borderRadius: 12,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>10% OFF First Appointment</div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.85)' }}>
              {eligibility.firstAppointmentEligible
                ? 'Valid on your first doctor consultation'
                : 'Already redeemed on first appointment ✓'}
            </div>
          </div>
          {eligibility.firstAppointmentEligible ? (
            <button
              type="button"
              onClick={onBookAppointmentClick}
              style={{
                background: '#ffffff',
                color: '#0f766e',
                border: 'none',
                borderRadius: 8,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
              }}
            >
              Book Now <ArrowRight size={13} />
            </button>
          ) : (
            <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.9 }}>Used ✓</span>
          )}
        </div>

        {/* 5% Medicine-Only Referral Bonus Pill (only when user signed up with a refer code) */}
        {eligibility.referralBonusEligible && (
          <div
            style={{
              background: 'rgba(255,255,255,0.18)',
              border: '1px dashed rgba(254, 243, 199, 0.75)',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>
                5% OFF All Medicines ({eligibility.referralBonusCode || 'REF5'})
              </div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.88)' }}>
                One-time referral bonus valid on medicines
              </div>
            </div>
            <button
              type="button"
              onClick={onOrderClick}
              style={{
                background: '#fef3c7',
                color: '#92400e',
                border: 'none',
                borderRadius: 8,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
              }}
            >
              Use on Medicines <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default WelcomeCouponBanner;
