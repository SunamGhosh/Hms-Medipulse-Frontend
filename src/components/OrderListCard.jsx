import React from 'react';
import {
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  ChevronRight,
  Headphones,
} from 'lucide-react';
import {
  OrderExchangeGate,
  OrderProductRatingCard,
  formatDateThenTime,
} from './OrderExtrasSection';

const STATUS_CONFIG = {
  paid:             { label: 'Order Placed',     icon: CheckCircle2, colorClass: 'green' },
  packed:           { label: 'Packed',           icon: CheckCircle2, colorClass: 'green' },
  processing:       { label: 'Packed',           icon: Clock,        colorClass: 'green' },
  shipped:          { label: 'Shipped',          icon: Truck,        colorClass: 'green' },
  in_transit:       { label: 'Proceed Further',  icon: Truck,        colorClass: 'green' },
  out_for_delivery: { label: 'Out for Delivery', icon: Truck,        colorClass: 'green' },
  delivered:        { label: 'Delivered',        icon: CheckCircle2, colorClass: 'blue'  },
  cancelled:        { label: 'Cancelled',        icon: XCircle,      colorClass: 'red'   },
  pending:          { label: 'Pending',          icon: Clock,        colorClass: 'green' },
};

/**
 * Compact order card matching the reference screenshot:
 * Status header + basic item box with clickable (>) arrow + Exchange/Return gate + compact 5-star strip.
 */
const OrderListCard = ({
  order,
  token,
  onOpenDetails,
  onOrderUpdated,
  onTrackOrder,
  onCancelOrder,
  onNeedHelp,
}) => {
  const items = order?.items || [];
  const firstItem = items[0];
  if (!order || !firstItem) return null;

  const orderStatus = order.status || 'pending';
  const statusCfg = STATUS_CONFIG[orderStatus] || STATUS_CONFIG.pending;
  const StatusIcon = statusCfg.icon;

  const isCancelled = orderStatus === 'cancelled';
  const isDelivered = orderStatus === 'delivered';
  const isActive = !isCancelled && !isDelivered;

  const placedAt = order.placed_at || order.createdAt;
  const deliveredAt = order.tracking?.delivered_at || placedAt;

  let timelineText = '';
  if (isDelivered) {
    // Delivered shows ONLY Date & Time (no place)
    timelineText = `On ${formatDateThenTime(deliveredAt)}`;
  } else if (isCancelled) {
    timelineText = `On ${formatDateThenTime(placedAt)} As per your request`;
  } else if (orderStatus === 'out_for_delivery') {
    const outPlace = order.tracking?.out_for_delivery_place;
    const outAt = order.tracking?.out_for_delivery_at;
    timelineText = `${outPlace ? `${outPlace} • ` : ''}${outAt ? formatDateThenTime(outAt) : 'Today'}`;
  } else if (orderStatus === 'in_transit') {
    const inPlace = order.tracking?.in_transit_place;
    const inAt = order.tracking?.in_transit_at;
    timelineText = `${inPlace ? `${inPlace} • ` : ''}${inAt ? formatDateThenTime(inAt) : 'In Transit'}`;
  } else if (orderStatus === 'shipped') {
    const shPlace = order.tracking?.shipped_place;
    const shAt = order.tracking?.shipped_at;
    timelineText = `${shPlace ? `${shPlace} • ` : ''}${shAt ? formatDateThenTime(shAt) : 'Shipped'}`;
  } else if (orderStatus === 'packed' || orderStatus === 'processing') {
    const pkAt = order.tracking?.packed_at || order.tracking?.processing_at;
    timelineText = `Packed${pkAt ? ` on ${formatDateThenTime(pkAt)}` : ' & ready for dispatch'}`;
  } else {
    const estDate = new Date(placedAt);
    estDate.setDate(estDate.getDate() + 3);
    const dateStr = estDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    timelineText = `Arriving by ${dateStr}`;
  }

  const basicDetails = [
    firstItem.strength,
    firstItem.unit,
    `Qty: ${firstItem.quantity}`,
    `₹${Number(firstItem.price || 0).toFixed(2)}`,
  ]
    .filter(Boolean)
    .join(' • ');

  const extraItemsCount = Math.max(0, items.length - 1);

  return (
    <div className="mo-item-card mo-compact-order-card">
      {/* Status Header */}
      <div className="mo-card-status-header">
        <div className={`mo-status-icon-box ${statusCfg.colorClass}`}>
          <StatusIcon size={18} />
        </div>
        <div className="mo-status-text-details">
          <span className={`mo-status-title-text ${statusCfg.colorClass}`}>
            {statusCfg.label}
          </span>
          <span className="mo-status-sub-text">{timelineText}</span>
        </div>
      </div>

      {/* Inner Box matching pasted layout */}
      <div className="mo-inner-order-shell">
        <button
          type="button"
          className="mo-nested-item-box mo-nested-item-btn"
          onClick={() => onOpenDetails(order._id, 0)}
          aria-label={`View full details for ${firstItem.medicine_name}`}
        >
          <div className="mo-nested-img-wrapper">
            <img
              src={firstItem.medicine_image || '/img/medicine_bottle.png'}
              alt={firstItem.medicine_name}
              className="mo-nested-img"
              onError={(e) => {
                e.target.src = '/img/medicine_bottle.png';
              }}
            />
          </div>
          <div className="mo-nested-info">
            <span className="mo-nested-brand">{firstItem.medicine_name}</span>
            <span className="mo-nested-desc">{basicDetails}</span>
            {extraItemsCount > 0 && (
              <span className="mo-more-items-chip">
                +{extraItemsCount} more item{extraItemsCount > 1 ? 's' : ''} in this order
              </span>
            )}
          </div>
          <ChevronRight size={20} className="mo-nested-chevron" />
        </button>

        {/* Active order controls (Track / Cancel / Need Help) */}
        {isActive && (
          <div className="mo-actions-button-row mo-compact-actions-row">
            <button
              type="button"
              className="mo-action-btn-flat"
              onClick={() => onTrackOrder && onTrackOrder({ ...order, orderId: order._id, item: firstItem })}
            >
              <Truck size={14} /> Track Item
            </button>
            <button
              type="button"
              className="mo-action-btn-flat"
              onClick={() => onCancelOrder && onCancelOrder(order._id)}
            >
              <XCircle size={14} /> Cancel Item
            </button>
            <button
              type="button"
              className="mo-action-btn-flat"
              onClick={() => onNeedHelp && onNeedHelp(order, firstItem)}
            >
              <Headphones size={14} /> Need Help?
            </button>
          </div>
        )}

        {/* Exchange / Return Gate inside card (only once delivered, 7 days from delivery date) */}
        {isDelivered && (
          <div className="mo-card-exchange-wrap">
            <OrderExchangeGate
              orderId={order._id}
              itemIndex={0}
              item={firstItem}
              orderStatus={orderStatus}
              deliveredAt={order.tracking?.delivered_at || order.updatedAt || placedAt}
              placedAt={placedAt}
              token={token}
              onOrderUpdated={onOrderUpdated}
            />
          </div>
        )}

        {/* Compact 5-Star Rating Strip at bottom of order box (only after delivered) */}
        {isDelivered && (
          <OrderProductRatingCard
            orderId={order._id}
            itemIndex={0}
            item={firstItem}
            orderStatus={orderStatus}
            token={token}
            onOrderUpdated={onOrderUpdated}
            compact
          />
        )}
      </div>
    </div>
  );
};

export default OrderListCard;
