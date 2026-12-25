import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  CreditCard,
  Headphones,
  KeyRound,
  Mail,
  MapPin,
  Package,
  Phone,
  Receipt,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import {
  OrderDeliveryRatingCard,
  OrderExchangeGate,
  OrderProductRatingCard,
  formatDateThenTime,
  formatGateDate,
} from './OrderExtrasSection';

const STATUS_DISPLAY = {
  paid:             { label: 'Order Placed',     tone: 'green', icon: CheckCircle2 },
  packed:           { label: 'Packed',           tone: 'green', icon: CheckCircle2 },
  processing:       { label: 'Packed',           tone: 'green', icon: Clock },
  shipped:          { label: 'Shipped',          tone: 'green', icon: Truck },
  in_transit:       { label: 'Proceed Further',  tone: 'green', icon: Truck },
  out_for_delivery: { label: 'Out for Delivery', tone: 'green', icon: Truck },
  delivered:        { label: 'Delivered',        tone: 'blue',  icon: CheckCircle2 },
  cancelled:        { label: 'Cancelled',        tone: 'red',   icon: XCircle },
  pending:          { label: 'Pending',          tone: 'green', icon: Clock },
};

function formatPaymentModeLabel(mode) {
  if (!mode) return 'Online Payment';
  const upper = String(mode).toUpperCase();
  if (upper === 'COD') return 'Cash on Delivery (COD)';
  if (upper === 'UPI') return 'UPI / Online Payment';
  if (upper === 'CARD') return 'Card Payment';
  return upper;
}

/**
 * Full Order Details view opened when clicking the (>) arrow on any order box.
 */
const OrderDetailsView = ({
  order,
  itemIndex,
  token,
  userProfile,
  onBack,
  onSelectItemIndex,
  onOrderUpdated,
  onTrackOrder,
  onCancelOrder,
  onNeedHelp,
}) => {
  const [showBreakup, setShowBreakup] = useState(false);

  if (!order) return null;

  const items = order.items || [];
  const safeIndex = items[itemIndex] ? itemIndex : 0;
  const item = items[safeIndex];
  if (!item) return null;

  const otherItems = items
    .map((it, idx) => ({ it, idx }))
    .filter(({ idx }) => idx !== safeIndex);

  const statusCfg = STATUS_DISPLAY[order.status] || STATUS_DISPLAY.pending;
  const StatusIcon = statusCfg.icon;
  const isCancelled = order.status === 'cancelled';
  const isDelivered = order.status === 'delivered';
  const isActive = !isCancelled && !isDelivered;

  const placedAt = order.placed_at || order.createdAt;
  const deliveredAt = order.tracking?.delivered_at || (isDelivered ? (order.updatedAt || placedAt) : null);

  // Delivery / status timestamp string: place + date/time for active transit, date/time ONLY for Delivered
  let statusTimestampLabel = '';
  if (isDelivered && deliveredAt) {
    statusTimestampLabel = `Delivered on ${formatDateThenTime(deliveredAt, true)}`;
  } else if (isCancelled) {
    statusTimestampLabel = `Cancelled on ${formatDateThenTime(placedAt, true)}`;
  } else if (order.status === 'out_for_delivery') {
    const p = order.tracking?.out_for_delivery_place;
    const t = order.tracking?.out_for_delivery_at || placedAt;
    statusTimestampLabel = `${p ? `${p} • ` : ''}${formatDateThenTime(t, true)}`;
  } else if (order.status === 'in_transit') {
    const p = order.tracking?.in_transit_place;
    const t = order.tracking?.in_transit_at || placedAt;
    statusTimestampLabel = `${p ? `${p} • ` : ''}${formatDateThenTime(t, true)}`;
  } else if (order.status === 'shipped') {
    const p = order.tracking?.shipped_place;
    const t = order.tracking?.shipped_at || placedAt;
    statusTimestampLabel = `${p ? `${p} • ` : ''}${formatDateThenTime(t, true)}`;
  } else if (order.status === 'packed' || order.status === 'processing') {
    const t = order.tracking?.packed_at || order.tracking?.processing_at || placedAt;
    statusTimestampLabel = `Packed on ${formatDateThenTime(t, true)}`;
  } else {
    statusTimestampLabel = `Ordered on ${formatDateThenTime(placedAt, true)}`;
  }

  // Price & breakup calculations
  const itemSubtotal = Number(item.subtotal ?? Number(item.price || 0) * Number(item.quantity || 1));
  const allItemsSubtotal = items.reduce(
    (sum, it) => sum + Number(it.subtotal ?? Number(it.price || 0) * Number(it.quantity || 1)),
    0
  );
  const otherItemsSubtotal = Math.max(0, allItemsSubtotal - itemSubtotal);
  const grandTotal = Number(order.grand_total ?? allItemsSubtotal);
  const discountAmount = Number(order.discount_amount || 0);
  const handlingDeliveryFee = Math.max(0, grandTotal + discountAmount - allItemsSubtotal);

  // Customer contact & address
  const customer = order.customer_details || {};
  const addr = order.delivery_address || {};
  const profileFullName = userProfile
    ? `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim()
    : '';
  const contactName =
    (customer.name && customer.name !== 'Customer' ? customer.name : '') ||
    addr.recipient_name ||
    profileFullName ||
    'Customer';
  const contactPhone = customer.phone || addr.phone || userProfile?.phone || '';
  const contactEmail = customer.email || userProfile?.email || '';
  const formattedAddress = [addr.street, addr.city, addr.state, addr.zip_code]
    .filter(Boolean)
    .join(', ');

  // Basic product details line
  const basicDetailsParts = [
    item.generic_name,
    item.strength,
    item.unit,
    item.category,
    item.manufacturer,
    `Qty: ${item.quantity}`,
  ].filter(Boolean);

  return (
    <div className="mo-details-container">
      {/* Top Back Navigation */}
      <div className="mo-details-topbar">
        <button type="button" className="mo-details-back-btn" onClick={onBack}>
          <ArrowLeft size={16} /> Back to My Orders
        </button>
        <span className={`mo-details-status-pill ${statusCfg.tone}`}>
          <StatusIcon size={14} /> {statusCfg.label}
        </span>
      </div>

      {/* 1. Product Image, Name & Basic Details */}
      <div className="mo-details-card">
        <div className="mo-details-product-row">
          <div className="mo-details-img-box">
            <img
              src={item.medicine_image || '/img/medicine_bottle.png'}
              alt={item.medicine_name}
              className="mo-details-img"
              onError={(e) => {
                e.target.src = '/img/medicine_bottle.png';
              }}
            />
          </div>
          <div className="mo-details-product-meta">
            <h3 className="mo-details-product-title">{item.medicine_name}</h3>
            <p className="mo-details-product-sub">{basicDetailsParts.join(' • ')}</p>
            <span className="mo-details-unit-price">
              ₹{Number(item.price || 0).toFixed(2)} per unit
            </span>
          </div>
        </div>

        {/* 2. Delivery / Status Date first and then Time */}
        <div className={`mo-details-delivery-banner ${statusCfg.tone}`}>
          <StatusIcon size={18} />
          <div className="mo-details-delivery-text">
            <strong>{statusCfg.label}</strong>
            <span>{statusTimestampLabel}</span>
          </div>
          {isActive && (
            <div className="mo-details-quick-actions">
              <button
                type="button"
                className="mo-action-btn-flat compact"
                onClick={() => onTrackOrder && onTrackOrder({ ...order, orderId: order._id, item })}
              >
                <Truck size={14} /> Track
              </button>
              <button
                type="button"
                className="mo-action-btn-flat compact"
                onClick={() => onCancelOrder && onCancelOrder(order._id)}
              >
                <XCircle size={14} /> Cancel
              </button>
            </div>
          )}
        </div>

        {/* 2b. Meesho/Myntra Style Delivery Security PIN & Delivery Partner Card */}
        {order.status === 'out_for_delivery' && order.delivery_otp && (
          <div style={{
            marginTop: 12,
            padding: '14px 16px',
            borderRadius: 12,
            background: 'linear-gradient(135deg, #f0fdfa 0%, #ecfdf5 100%)',
            border: '1.5px solid #5eead4',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <KeyRound size={20} color="#0d9488" />
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: '#0f766e' }}>
                  Delivery Security PIN (OTP)
                </div>
                <div style={{ fontSize: 12, color: '#065f46' }}>
                  Share this PIN with your delivery partner at handover
                  {order.payment_mode === 'COD' && order.payment_status !== 'paid'
                    ? ` • Keep ₹${Number(order.grand_total || 0).toFixed(0)} ready (COD)`
                    : ''}
                </div>
              </div>
            </div>
            <div style={{
              fontFamily: 'monospace',
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: 4,
              background: '#ffffff',
              color: '#0f172a',
              border: '1.5px solid #99f6e4',
              padding: '6px 14px',
              borderRadius: 10
            }}>
              {order.delivery_otp}
            </div>
          </div>
        )}

        {order.delivery_partner && !isCancelled && (
          <div style={{
            marginTop: 10,
            padding: '11px 14px',
            borderRadius: 10,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Truck size={18} color="#0d9488" />
              <div>
                <div style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Delivery Partner</div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
                  {order.delivery_partner.first_name} {order.delivery_partner.last_name}
                </div>
              </div>
            </div>
            {order.delivery_partner.phone && (
              <a
                href={`tel:${order.delivery_partner.phone}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#10b981',
                  color: '#ffffff',
                  textDecoration: 'none',
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: 12.5,
                  fontWeight: 700
                }}
              >
                <Phone size={13} /> Call Partner
              </a>
            )}
          </div>
        )}

        {/* 3. Exchange / Return Window Gate (only when delivered, 7 days from delivery date) */}
        {isDelivered && (
          <div className="mo-details-exchange-slot">
            <OrderExchangeGate
              orderId={order._id}
              itemIndex={safeIndex}
              item={item}
              orderStatus={order.status}
              deliveredAt={deliveredAt}
              placedAt={placedAt}
              token={token}
              onOrderUpdated={onOrderUpdated}
            />
          </div>
        )}
      </div>

      {/* 4. (n) more items in this order */}
      {otherItems.length > 0 && (
        <div className="mo-details-card">
          <div className="mo-details-section-heading">
            <Package size={16} />
            <span>
              {otherItems.length} more item{otherItems.length > 1 ? 's' : ''} in this order
            </span>
          </div>
          <div className="mo-details-other-items-list">
            {otherItems.map(({ it, idx }) => (
              <button
                key={`${order._id}-other-${idx}`}
                type="button"
                className="mo-details-other-item-row"
                onClick={() => onSelectItemIndex && onSelectItemIndex(idx)}
              >
                <img
                  src={it.medicine_image || '/img/medicine_bottle.png'}
                  alt={it.medicine_name}
                  className="mo-details-other-thumb"
                  onError={(e) => {
                    e.target.src = '/img/medicine_bottle.png';
                  }}
                />
                <div className="mo-details-other-info">
                  <span className="mo-details-other-name">{it.medicine_name}</span>
                  <span className="mo-details-other-sub">
                    Qty: {it.quantity} • ₹{Number(it.subtotal ?? it.price * it.quantity).toFixed(2)}
                  </span>
                </div>
                <ChevronRight size={16} className="mo-nested-chevron" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Order Product Expiry Date */}
      <div className="mo-details-card mo-details-expiry-row">
        <div className="mo-details-icon-label">
          <Calendar size={17} className="mo-details-teal-icon" />
          <span>Product Expiry Date</span>
        </div>
        <strong className="mo-details-expiry-value">
          {item.expiry_date ? formatGateDate(item.expiry_date) : 'Not specified'}
        </strong>
      </div>

      {/* 6. Rate your Delivery Experience, then Rate this Product (only after delivered) */}
      {isDelivered && (
        <div className="mo-details-ratings-group">
          <OrderDeliveryRatingCard
            orderId={order._id}
            itemIndex={safeIndex}
            item={item}
            orderStatus={order.status}
            token={token}
            onOrderUpdated={onOrderUpdated}
          />
          <OrderProductRatingCard
            orderId={order._id}
            itemIndex={safeIndex}
            item={item}
            orderStatus={order.status}
            token={token}
            onOrderUpdated={onOrderUpdated}
          />
        </div>
      )}

      {/* 7. Delivered To Details (Contact Details + Delivery Address) */}
      <div className="mo-details-card">
        <div className="mo-details-section-heading">
          <MapPin size={16} />
          <span>Delivered to</span>
        </div>
        <div className="mo-details-delivered-grid">
          <div className="mo-details-subblock">
            <span className="mo-details-sublabel">Contact details</span>
            <div className="mo-details-contact-line">
              <User size={14} /> <span>{contactName}</span>
            </div>
            <div className="mo-details-contact-line">
              <Phone size={14} /> <span>{contactPhone || 'Phone not provided'}</span>
            </div>
            {contactEmail && (
              <div className="mo-details-contact-line">
                <Mail size={14} /> <span>{contactEmail}</span>
              </div>
            )}
          </div>

          <div className="mo-details-subblock">
            <span className="mo-details-sublabel">Delivery address</span>
            <p className="mo-details-address-text">
              {formattedAddress || 'Address not provided'}
            </p>
          </div>
        </div>
      </div>

      {/* 8. Item Price & View Breakup Button + 9. Payment Status & Mode */}
      <div className="mo-details-card">
        <div className="mo-details-price-row">
          <div>
            <span className="mo-details-sublabel">Item Price</span>
            <div className="mo-details-price-amount">₹{itemSubtotal.toFixed(2)}</div>
          </div>
          <button
            type="button"
            className="mo-view-breakup-btn"
            onClick={() => setShowBreakup((prev) => !prev)}
          >
            <Receipt size={15} />
            <span>View Breakup</span>
            {showBreakup ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {showBreakup && (
          <div className="mo-breakup-panel">
            <div className="mo-breakup-line">
              <span>
                {item.medicine_name} (₹{Number(item.price || 0).toFixed(2)} × {item.quantity})
              </span>
              <span>₹{itemSubtotal.toFixed(2)}</span>
            </div>
            {otherItemsSubtotal > 0 && (
              <div className="mo-breakup-line">
                <span>Other items in order ({otherItems.length})</span>
                <span>₹{otherItemsSubtotal.toFixed(2)}</span>
              </div>
            )}
            <div className="mo-breakup-line">
              <span>Delivery &amp; Handling Fee</span>
              <span>₹{handlingDeliveryFee.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="mo-breakup-line" style={{ color: '#0d9488', fontWeight: 700 }}>
                <span>10% First-Order Coupon ({order.coupon_code || 'WELCOME10'})</span>
                <span>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="mo-breakup-line total">
              <span>Total Order Amount</span>
              <span>₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>
        )}

        <div className="mo-details-payment-row">
          <div className="mo-details-icon-label">
            <CreditCard size={16} className="mo-details-teal-icon" />
            <div>
              <span className="mo-details-sublabel">Payment Status &amp; Mode</span>
              <div className="mo-details-payment-mode">
                {formatPaymentModeLabel(order.payment_mode)}
              </div>
            </div>
          </div>
          <span
            className={`mo-payment-status-pill ${String(order.payment_status || 'paid').toLowerCase()}`}
          >
            {String(order.payment_status || 'paid').toUpperCase()}
          </span>
        </div>
      </div>

      {/* 10. Order Details (Ordered On & Order ID) */}
      <div className="mo-details-card">
        <div className="mo-details-section-heading">
          <Clock size={16} />
          <span>Order Details</span>
        </div>
        <div className="mo-details-meta-grid">
          <div className="mo-details-meta-row">
            <span>Ordered on</span>
            <strong>{formatDateThenTime(placedAt, true)}</strong>
          </div>
          <div className="mo-details-meta-row">
            <span>Order ID</span>
            <strong className="mo-order-id-code">{order._id}</strong>
          </div>
        </div>
        {onNeedHelp && !isCancelled && (
          <button
            type="button"
            className="mo-action-btn-flat mo-details-help-btn"
            onClick={() => onNeedHelp(order, item)}
          >
            <Headphones size={15} /> Need Help with this Order?
          </button>
        )}
      </div>
    </div>
  );
};

export default OrderDetailsView;
