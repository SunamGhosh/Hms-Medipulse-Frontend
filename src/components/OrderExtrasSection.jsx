import React, { useState, useEffect, useRef } from 'react';
import { Star, RotateCcw, Lock, CheckCircle2, Camera } from 'lucide-react';
import toast from 'react-hot-toast';
import API_BASE_URL from '../config/api';

export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const DELIVERY_EXPERIENCE_OPTIONS = [
  { value: 1, label: 'Very Bad', emoji: '😠', tone: 'very-bad' },
  { value: 2, label: 'Bad', emoji: '😕', tone: 'bad' },
  { value: 3, label: 'Good', emoji: '🙂', tone: 'good' },
  { value: 4, label: 'Great', emoji: '😊', tone: 'great' },
  { value: 5, label: 'Excellent', emoji: '🤩', tone: 'excellent' },
];

export const EXCHANGE_REASONS = {
  exchange: [
    'Received wrong medicine',
    'Damaged or broken packaging',
    'Near expiry or expired medicine received',
    'Wrong dosage or pack size delivered',
    'Missing item or quantity mismatch',
  ],
  return: [
    'Received wrong medicine',
    'Damaged or broken packaging',
    'Near expiry or expired medicine received',
    'Doctor changed prescription',
    'Order delivered too late',
    'Medicine no longer needed',
  ],
};

export function formatGateDate(dateInput) {
  const dateObj = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(dateObj.getTime())) return '—';
  return dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats date first and then time, matching "Thu, 10 Dec, 2:22 PM" or "Thu, 10 Dec 2026, 2:22 PM".
 */
export function formatDateThenTime(dateInput, includeYear = false) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  const datePart = d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
  const timePart = d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

/**
 * 7-day Exchange/Return Window Gate for placed non-cancelled orders.
 */
export const OrderExchangeGate = ({
  orderId,
  itemIndex,
  item,
  orderStatus,
  deliveredAt,
  placedAt,
  token,
  onOrderUpdated,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showExchangeForm, setShowExchangeForm] = useState(false);
  const [exchangeType, setExchangeType] = useState('exchange');
  const [exchangeReason, setExchangeReason] = useState('');
  const [customerUpi, setCustomerUpi] = useState('');
  const [userPhotoFile, setUserPhotoFile] = useState(null);
  const [userPhotoPreview, setUserPhotoPreview] = useState('');
  const [conditionAccepted, setConditionAccepted] = useState(false);
  const [submittingExchange, setSubmittingExchange] = useState(false);
  const userPhotoInputRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setShowExchangeForm(false);
    setExchangeReason('');
    setCustomerUpi('');
    setUserPhotoFile(null);
    setUserPhotoPreview('');
    setConditionAccepted(false);
  }, [orderId, itemIndex]);

  // Exchange/return comes ONLY when product gets delivered
  if (orderStatus !== 'delivered') return null;

  const authToken = token || localStorage.getItem('userToken');
  const deliveryBaseDate = deliveredAt ? new Date(deliveredAt) : (placedAt ? new Date(placedAt) : new Date());
  const closingDate = new Date(deliveryBaseDate.getTime() + SEVEN_DAYS_MS);
  const closingDateStr = formatGateDate(closingDate);
  const isWindowOpen = closingDate.getTime() - nowMs > 0;

  const exchangeStatus = item?.exchange_status || 'none';
  const hasExchangeRequest = exchangeStatus !== 'none';

  const handleSubmitExchange = async (e) => {
    e.preventDefault();
    if (!isWindowOpen) {
      toast.error(`Exchange/return window closed on ${closingDateStr}`);
      return;
    }
    if (!exchangeReason) {
      toast.error(`Please select a reason for ${exchangeType}`);
      return;
    }
    if (!conditionAccepted) {
      toast.error('Please accept that the product is in its real condition only');
      return;
    }
    setSubmittingExchange(true);
    try {
      const formData = new FormData();
      formData.append('medicine_id', String(item.medicine_id || ''));
      formData.append('item_index', String(itemIndex));
      formData.append('exchange_type', exchangeType);
      formData.append('exchange_reason', exchangeReason);
      formData.append('condition_accepted', String(conditionAccepted));
      if (exchangeType === 'return' && customerUpi.trim()) {
        formData.append('customer_upi', customerUpi.trim());
      }
      if (userPhotoFile) {
        formData.append('user_photo', userPhotoFile);
      }

      const res = await fetch(`${API_BASE_URL}/api/payment/order-exchange/${orderId}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.order) {
        toast.success(data.message || 'Request submitted successfully');
        setShowExchangeForm(false);
        setExchangeReason('');
        setCustomerUpi('');
        setUserPhotoFile(null);
        setUserPhotoPreview('');
        setConditionAccepted(false);
        if (onOrderUpdated) onOrderUpdated(data.order);
      } else {
        toast.error(data.message || 'Unable to submit exchange/return request');
      }
    } catch (err) {
      console.error('Error submitting exchange/return:', err);
      toast.error('Network error while submitting request');
    } finally {
      setSubmittingExchange(false);
    }
  };

  if (hasExchangeRequest) {
    const stageMap = {
      requested: 'Requested — Delivery partner will pick up & click QC photo',
      pickup_photo_sent: 'Pickup photo sent to Pharmacist — awaiting New Medicine approval',
      approved_by_pharmacist: 'New Medicine approved by Pharmacist',
      new_medicine_approved: 'New Medicine approved by Pharmacist — ready for delivery',
      rejected_by_pharmacist: item.exchange_rejection_reason ? `Rejected: ${item.exchange_rejection_reason}` : 'Rejected by Pharmacist',
      pickup_completed: 'Old item picked up & QC photo sent to Pharmacist',
      exchange_delivered: 'New Replacement medicine delivered ✓',
      return_picked_up: 'Return picked up — photo sent to Pharmacist for UPI approval',
      upi_refund_initiated: `UPI refund ₹${Number(item.exchange_refund_amount || item.subtotal || 0).toFixed(0)} approved by Pharmacist ✓`,
      completed: 'Completed ✓',
    };
    const stageLabel = stageMap[item.exchange_stage] || stageMap.requested;
    const isRejected = exchangeStatus === 'rejected';
    return (
      <div className="mo-exchange-gate requested" style={isRejected ? { borderColor: '#fecaca', background: '#fef2f2' } : undefined}>
        <div className="mo-exchange-status-row">
          <div className="mo-exchange-info">
            <CheckCircle2 size={15} className="mo-exchange-icon requested" style={isRejected ? { color: '#dc2626' } : undefined} />
            <span>
              <strong>
                {item.exchange_type === 'return' ? 'Return' : 'Exchange'} {exchangeStatus}
              </strong>
              {item.exchange_reason ? ` — ${item.exchange_reason}` : ''}
              {stageLabel ? ` (${stageLabel})` : ''}
            </span>
          </div>
          <span
            className="mo-exchange-pill requested"
            style={isRejected ? { background: '#fee2e2', color: '#b91c1c' } : undefined}
          >
            {item.exchange_type === 'return' && item.exchange_refund_status === 'completed'
              ? `UPI Refunded ₹${item.exchange_refund_amount || item.subtotal || 0}`
              : `${item.exchange_type === 'return' ? 'Return' : 'Exchange'} ${
                  exchangeStatus === 'completed'
                    ? 'Completed'
                    : exchangeStatus === 'approved'
                    ? 'Approved'
                    : exchangeStatus === 'rejected'
                    ? 'Rejected'
                    : 'Requested'
                }`}
          </span>
        </div>
        {(item.exchange_customer_upi || item.exchange_user_photo || item.exchange_pickup_photo || item.exchange_delivered_photo) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, alignItems: 'center', fontSize: 12, color: '#0f766e' }}>
            {item.exchange_customer_upi && (
              <span><strong>Refund UPI:</strong> {item.exchange_customer_upi}</span>
            )}
            {item.exchange_user_photo && (
              <a href={item.exchange_user_photo} target="_blank" rel="noreferrer" style={{ color: '#0d9488', fontWeight: 700, textDecoration: 'underline' }}>
                Your Photo
              </a>
            )}
            {item.exchange_pickup_photo && (
              <a href={item.exchange_pickup_photo} target="_blank" rel="noreferrer" style={{ color: '#0d9488', fontWeight: 700, textDecoration: 'underline' }}>
                Pickup Photo
              </a>
            )}
            {item.exchange_delivered_photo && (
              <a href={item.exchange_delivered_photo} target="_blank" rel="noreferrer" style={{ color: '#0d9488', fontWeight: 700, textDecoration: 'underline' }}>
                New Medicine Photo
              </a>
            )}
          </div>
        )}
      </div>
    );
  }

  if (!isWindowOpen) {
    return (
      <div className="mo-exchange-gate closed">
        <div className="mo-exchange-status-row">
          <div className="mo-exchange-info closed">
            <Lock size={15} className="mo-exchange-icon closed" />
            <span>Exchange/return window closed on {closingDateStr}</span>
          </div>
          <span className="mo-exchange-pill closed">Window Closed</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mo-exchange-gate open-minimal">
      <button
        type="button"
        className="mo-exchange-wide-btn"
        onClick={() => setShowExchangeForm((prev) => !prev)}
      >
        <RotateCcw size={15} />
        <span>{showExchangeForm ? 'Close Exchange / Return' : 'Exchange / Return'}</span>
      </button>

      <div className="mo-exchange-till-line">
        <CheckCircle2 size={15} className="mo-exchange-icon open" />
        <span>
          Exchange/Return available until <strong>{closingDateStr}</strong>
        </span>
      </div>

      {showExchangeForm && (
        <form className="mo-exchange-form" onSubmit={handleSubmitExchange}>
          <div className="mo-exchange-type-row">
            <label className={`mo-exchange-radio ${exchangeType === 'exchange' ? 'active' : ''}`}>
              <input
                type="radio"
                name={`exType-${orderId}-${itemIndex}`}
                value="exchange"
                checked={exchangeType === 'exchange'}
                onChange={() => {
                  setExchangeType('exchange');
                  setExchangeReason('');
                  setConditionAccepted(false);
                }}
              />
              Exchange Item
            </label>
            <label className={`mo-exchange-radio ${exchangeType === 'return' ? 'active' : ''}`}>
              <input
                type="radio"
                name={`exType-${orderId}-${itemIndex}`}
                value="return"
                checked={exchangeType === 'return'}
                onChange={() => {
                  setExchangeType('return');
                  setExchangeReason('');
                  setConditionAccepted(false);
                }}
              />
              Return Item
            </label>
          </div>
          <div className="mo-exchange-input-row">
            <select
              className="mo-exchange-reason-input"
              value={exchangeReason}
              onChange={(e) => setExchangeReason(e.target.value)}
              required
            >
              <option value="" disabled>
                Select a reason for {exchangeType}...
              </option>
              {EXCHANGE_REASONS[exchangeType].map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="mo-exchange-submit-btn"
              disabled={submittingExchange || !exchangeReason || !conditionAccepted}
            >
              {submittingExchange ? 'Submitting...' : `Confirm ${exchangeType === 'return' ? 'Return' : 'Exchange'}`}
            </button>
          </div>
          {exchangeType === 'return' && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                type="text"
                className="mo-exchange-reason-input"
                style={{ width: '100%', boxSizing: 'border-box' }}
                placeholder="Enter your UPI ID for refund (e.g. name@okaxis or 9876543210@ybl)"
                value={customerUpi}
                onChange={(e) => setCustomerUpi(e.target.value)}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => userPhotoInputRef.current?.click()}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '6px 12px', borderRadius: 8, border: '1.5px solid #99f6e4',
                    background: '#f0fdfa', color: '#0f766e', fontWeight: 700, fontSize: 12.5, cursor: 'pointer'
                  }}
                >
                  <Camera size={14} /> {userPhotoPreview ? 'Change Product Photo' : 'Click / Upload Product Photo (for Pharmacist)'}
                </button>
                <input
                  ref={userPhotoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUserPhotoFile(f);
                    const r = new FileReader();
                    r.onload = () => setUserPhotoPreview(String(r.result || ''));
                    r.readAsDataURL(f);
                  }}
                />
                {userPhotoPreview && (
                  <img
                    src={userPhotoPreview}
                    alt="Product condition"
                    style={{ width: 42, height: 42, objectFit: 'cover', borderRadius: 6, border: '1px solid #cbd5e1' }}
                  />
                )}
              </div>
            </div>
          )}
          <label className="mo-condition-checkbox-row">
            <input
              type="checkbox"
              checked={conditionAccepted}
              onChange={(e) => setConditionAccepted(e.target.checked)}
              required
            />
            <span>I accept that the product is in its real condition only</span>
          </label>
        </form>
      )}
    </div>
  );
};

/**
 * 5-Star Product Rating bar with "Write Review" button aside the 5 stars.
 */
export const OrderProductRatingCard = ({
  orderId,
  itemIndex,
  item,
  orderStatus,
  token,
  onOrderUpdated,
  compact = false,
}) => {
  const [rating, setRating] = useState(item?.rating || 0);
  const [hoverRating, setHoverRating] = useState(0);
  const [showWriteReview, setShowWriteReview] = useState(false);
  const [reviewComment, setReviewComment] = useState(item?.review_comment || '');
  const [savingReview, setSavingReview] = useState(false);

  useEffect(() => {
    setRating(item?.rating || 0);
    setReviewComment(item?.review_comment || '');
    setShowWriteReview(false);
  }, [orderId, itemIndex]);

  useEffect(() => {
    if (!showWriteReview) {
      setRating(item?.rating || 0);
      setReviewComment(item?.review_comment || '');
    }
  }, [item?.rating, item?.review_comment, showWriteReview]);

  if (orderStatus && orderStatus !== 'delivered') return null;

  const authToken = token || localStorage.getItem('userToken');

  const submitProductRatingAndReview = async (targetRating, targetComment, closeAfter = false) => {
    const trimmedComment = typeof targetComment === 'string' ? targetComment.trim() : undefined;
    const hasRating = Number.isFinite(Number(targetRating)) && Number(targetRating) >= 1 && Number(targetRating) <= 5;
    const hasComment = Boolean(trimmedComment);

    if ((!hasRating && !hasComment) || savingReview) {
      if (!savingReview) {
        toast.error('Please write a review or select a star rating');
      }
      return false;
    }
    const prevRating = rating;
    if (hasRating) setRating(targetRating);
    setSavingReview(true);
    try {
      const payload = {
        medicine_id: item.medicine_id,
        item_index: itemIndex,
      };
      if (hasRating) {
        payload.rating = targetRating;
      }
      if (typeof targetComment === 'string') {
        payload.review_comment = trimmedComment;
      }
      const res = await fetch(`${API_BASE_URL}/review/order/${orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success && data.order) {
        toast.success(closeAfter ? 'Review submitted successfully!' : `Rated ${targetRating}/5 stars!`);
        if (closeAfter) setShowWriteReview(false);
        if (onOrderUpdated) onOrderUpdated(data.order);
        return true;
      } else {
        setRating(prevRating);
        toast.error(data.message || 'Failed to save review');
        return false;
      }
    } catch (err) {
      setRating(prevRating);
      console.error('Error saving review:', err);
      toast.error('Network error while saving review');
      return false;
    } finally {
      setSavingReview(false);
    }
  };

  const handleSelectRating = (starVal) => {
    submitProductRatingAndReview(starVal, undefined, false);
  };

  const handleSaveWrittenReview = (e) => {
    e.preventDefault();
    if (!reviewComment.trim() && rating < 1) {
      toast.error('Please write your review or select stars');
      return;
    }
    submitProductRatingAndReview(rating >= 1 ? rating : null, reviewComment, true);
  };

  const activeStars = hoverRating || rating;

  return (
    <div className={`mo-review-box mo-product-rating-card ${compact ? 'compact' : ''}`}>
      <div className="mo-review-header">
        <div className="mo-product-rating-title-group">
          <span className="mo-review-label">Rate this product</span>
          {!compact && (
            <span className="mo-rating-subhint">How was {item?.medicine_name || 'this product'}?</span>
          )}
        </div>
        <div className="mo-stars-and-write-row">
          <div className="mo-stars-row" onMouseLeave={() => setHoverRating(0)}>
            {[1, 2, 3, 4, 5].map((starVal) => {
              const filled = starVal <= activeStars;
              return (
                <button
                  key={starVal}
                  type="button"
                  className={`mo-star-btn ${filled ? 'filled' : ''}`}
                  aria-label={`Rate product ${starVal} star${starVal > 1 ? 's' : ''}`}
                  disabled={savingReview}
                  onMouseEnter={() => setHoverRating(starVal)}
                  onClick={() => handleSelectRating(starVal)}
                >
                  <Star
                    size={compact ? 19 : 21}
                    fill={filled ? '#f59e0b' : 'none'}
                    stroke={filled ? '#f59e0b' : '#94a3b8'}
                  />
                </button>
              );
            })}
            {rating > 0 && <span className="mo-rating-score">{rating}/5</span>}
          </div>

          <button
            type="button"
            className="mo-write-review-btn"
            onClick={() => setShowWriteReview((prev) => !prev)}
          >
            {showWriteReview ? 'Close' : item?.review_comment ? 'Edit Review' : 'Write Review'}
          </button>
        </div>
      </div>

      {!showWriteReview && item?.review_comment && (
        <p className="mo-review-saved-comment">"{item.review_comment}"</p>
      )}

      {showWriteReview && (
        <form className="mo-review-form-row" onSubmit={handleSaveWrittenReview}>
          <textarea
            className="mo-review-textarea"
            rows={2}
            placeholder="Write your review about this product..."
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
          />
          <div className="mo-review-form-actions">
            <button
              type="submit"
              className="mo-review-submit-btn"
              disabled={savingReview}
            >
              {savingReview ? 'Saving...' : 'Submit Review'}
            </button>
            <button
              type="button"
              className="mo-review-cancel-btn"
              onClick={() => {
                setReviewComment(item?.review_comment || '');
                setShowWriteReview(false);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
};

/**
 * Delivery Experience Rating card with cartoon courier holding product + Very Bad to Excellent.
 */
export const OrderDeliveryRatingCard = ({
  orderId,
  itemIndex,
  item,
  orderStatus,
  token,
  onOrderUpdated,
}) => {
  const [deliveryRating, setDeliveryRating] = useState(item?.delivery_rating || 0);
  const [savingDeliveryRating, setSavingDeliveryRating] = useState(false);

  useEffect(() => {
    setDeliveryRating(item?.delivery_rating || 0);
  }, [orderId, itemIndex, item?.delivery_rating]);

  if (orderStatus && orderStatus !== 'delivered') return null;

  const authToken = token || localStorage.getItem('userToken');

  const handleSelectDeliveryRating = async (option) => {
    if (!option?.value || savingDeliveryRating) return;
    const prevDeliveryRating = deliveryRating;
    setDeliveryRating(option.value);
    setSavingDeliveryRating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/review/order/${orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          medicine_id: item.medicine_id,
          item_index: itemIndex,
          delivery_rating: option.value,
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        toast.success(`Delivery rated: ${option.label}!`);
        if (onOrderUpdated) onOrderUpdated(data.order);
      } else {
        setDeliveryRating(prevDeliveryRating);
        toast.error(data.message || 'Failed to save delivery rating');
      }
    } catch (err) {
      setDeliveryRating(prevDeliveryRating);
      console.error('Error saving delivery rating:', err);
      toast.error('Network error while saving delivery rating');
    } finally {
      setSavingDeliveryRating(false);
    }
  };

  const selectedOption = DELIVERY_EXPERIENCE_OPTIONS.find((o) => o.value === deliveryRating);

  return (
    <div className="mo-review-box mo-delivery-rating-card">
      <div className="mo-delivery-header">
        <div className="mo-delivery-avatar-wrap">
          <img
            src="/img/delivery-courier-cartoon.jpg"
            alt="Delivery partner with product"
            className="mo-delivery-avatar-img"
          />
        </div>
        <div className="mo-delivery-title-block">
          <div className="mo-delivery-title-row">
            <span className="mo-review-label">Rate your delivery experience</span>
            {selectedOption && (
              <span className={`mo-delivery-selected-badge ${selectedOption.tone}`}>
                {selectedOption.label}
              </span>
            )}
          </div>
          <span className="mo-rating-subhint">How was the packaging &amp; doorstep delivery?</span>
        </div>
      </div>

      <div className="mo-delivery-options-row" role="radiogroup" aria-label="Delivery experience rating">
        {DELIVERY_EXPERIENCE_OPTIONS.map((option) => {
          const isSelected = deliveryRating === option.value;
          return (
            <button
              key={option.value}
              type="button"
              disabled={savingDeliveryRating}
              className={`mo-delivery-option-btn tone-${option.tone} ${isSelected ? 'selected' : ''}`}
              onClick={() => handleSelectDeliveryRating(option)}
            >
              <span className="mo-delivery-emoji" aria-hidden="true">{option.emoji}</span>
              <span className="mo-delivery-option-label">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default function OrderExtrasSection(props) {
  return (
    <div className="mo-extras-wrapper">
      <OrderExchangeGate {...props} />
      <OrderProductRatingCard {...props} compact />
    </div>
  );
}
