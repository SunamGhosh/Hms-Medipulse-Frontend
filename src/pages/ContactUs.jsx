import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  RotateCcw,
  ArrowLeft,
  Send,
  Search,
  MapPin,
  Phone,
  Mail,
  HelpCircle,
  MessageSquare,
  Copy,
  Check,
  Loader2,
  LogIn,
} from 'lucide-react';
import toast from 'react-hot-toast';
import ProfileDropdown from '../components/ProfileDropdown';
import MobileNavMenu from '../components/MobileNavMenu';
import { confirmAction } from '../components/ConfirmModal';
import { OrderExchangeGate, formatGateDate } from '../components/OrderExtrasSection';
import API_BASE_URL from '../config/api';
import './ContactUs.css';

const QUERY_TABS = {
  ORDERS: 'orders',
  NON_ORDER: 'non_order',
  RECENT: 'recent',
  FAQ: 'faq',
};

const ORDER_FILTER_CHIPS = [
  { key: 'all', label: 'All Recent' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'exchanged', label: 'Exchanged / Returned' },
  { key: 'cancelled', label: 'Cancelled' },
];

const ORDER_QUERY_TOPICS = [
  'Order not delivered / delayed',
  'Received wrong or damaged medicine',
  'Exchange / Return request help',
  'Payment or refund status inquiry',
  'Expiry date or packaging concern',
  'Other order related query',
];

const NON_ORDER_CATEGORIES = [
  'Doctor Consultation & Video Call',
  '10% Welcome Coupon (WELCOME10)',
  'Payment & Refund Inquiry',
  'Medical Records & Prescriptions',
  'Account & Profile Assistance',
];

const FAQ_ITEMS = [
  {
    q: 'How does the 7-day Exchange / Return window work?',
    a: 'Once your order is marked Delivered, the Exchange / Return option becomes active for 7 days from the delivery date. Select your preset reason and accept the real-condition confirmation checkbox to submit a request.',
  },
  {
    q: 'When can I rate my delivered medicine and delivery experience?',
    a: 'After your order is delivered, you can rate both the product (5 stars + written review) and your delivery experience (Very Bad to Excellent) inside My Orders.',
  },
  {
    q: 'How do I get the 10% New User Welcome Discount (WELCOME10)?',
    a: 'When you log in as a new user, you receive a 10% discount coupon (WELCOME10) eligible on both your first pharmacy order in Cart and your first doctor appointment booking.',
  },
  {
    q: 'How can I cancel an active order?',
    a: 'Click ORDERS (Manage your purchases) or select any active order under Order Related Queries here in Help Center and click Cancel Order before it is delivered.',
  },
  {
    q: 'How do appointment refunds work if a doctor cancels or misses a slot?',
    a: 'If a paid appointment is cancelled by the doctor or expires due to doctor non-attendance, you can claim a 100% refund directly from the Appointments section of your Dashboard.',
  },
];

function getItemHelpStatusMeta(order, item) {
  const hasExchange = item?.exchange_status && item.exchange_status !== 'none';
  if (hasExchange) {
    const labelPrefix = item.exchange_type === 'return' ? 'Return' : 'Exchange';
    return {
      key: 'exchanged',
      label: `${labelPrefix} ${item.exchange_status === 'requested' ? 'Requested' : item.exchange_status}`,
      tone: 'teal',
      icon: RotateCcw,
      dateText: item.exchange_requested_at
        ? `Requested on ${formatShortWeekdayDate(item.exchange_requested_at)}`
        : `On ${formatShortWeekdayDate(order.placed_at || order.createdAt)}`,
    };
  }
  if (order.status === 'delivered') {
    return {
      key: 'delivered',
      label: 'Delivered',
      tone: 'teal',
      icon: CheckCircle2,
      dateText: `On ${formatShortWeekdayDate(order.tracking?.delivered_at || order.updatedAt || order.placed_at)}`,
    };
  }
  if (order.status === 'cancelled') {
    return {
      key: 'cancelled',
      label: 'Cancelled',
      tone: 'red',
      icon: XCircle,
      dateText: `On ${formatShortWeekdayDate(order.updatedAt || order.placed_at)}`,
    };
  }
  const activeLabels = {
    paid: 'Order Placed',
    packed: 'Packed',
    processing: 'Packed',
    shipped: 'Shipped',
    in_transit: 'Proceed Further',
    out_for_delivery: 'Out for Delivery',
    pending: 'Pending',
  };
  return {
    key: 'active',
    label: activeLabels[order.status] || 'Order Placed',
    tone: 'green',
    icon: order.status === 'shipped' || order.status === 'out_for_delivery' ? Truck : Clock,
    dateText: `On ${formatShortWeekdayDate(order.placed_at || order.createdAt)}`,
  };
}

function formatShortWeekdayDate(dateInput) {
  if (!dateInput) return '—';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

const ContactUs = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('userToken');

  const [activeTab, setActiveTab] = useState(QUERY_TABS.ORDERS);
  const [orderFilter, setOrderFilter] = useState('all');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(Boolean(token));

  const [tickets, setTickets] = useState([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);

  const [selectedItemTarget, setSelectedItemTarget] = useState(null); // { orderId, itemIndex }
  const [orderQueryTopic, setOrderQueryTopic] = useState(ORDER_QUERY_TOPICS[0]);
  const [orderQueryMessage, setOrderQueryMessage] = useState('');
  const [submittingOrderTicket, setSubmittingOrderTicket] = useState(false);

  // Non-order form state
  const [nonOrderCategory, setNonOrderCategory] = useState(NON_ORDER_CATEGORIES[0]);
  const [nonOrderSubject, setNonOrderSubject] = useState('');
  const [nonOrderMessage, setNonOrderMessage] = useState('');
  const [submittingNonOrderTicket, setSubmittingNonOrderTicket] = useState(false);

  // FAQ & Postal Address modal/panel
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [showPostalModal, setShowPostalModal] = useState(false);
  const [copiedPostal, setCopiedPostal] = useState(false);

  const fetchOrders = useCallback(async (silent = false) => {
    if (!token) {
      setOrdersLoading(false);
      return;
    }
    if (!silent) setOrdersLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/payment/my-orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOrders(data.orders || []);
      }
    } catch {
      /* silent polling fallback */
    } finally {
      if (!silent) setOrdersLoading(false);
    }
  }, [token]);

  const fetchTickets = useCallback(async (silent = false) => {
    if (!token) return;
    if (!silent) setTicketsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/support/my-tickets`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTickets(data.tickets || []);
      }
    } catch {
      /* silent */
    } finally {
      if (!silent) setTicketsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!token) return;
    fetchOrders();
    fetchTickets();
    const timer = setInterval(() => {
      fetchOrders(true);
      fetchTickets(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [token, fetchOrders, fetchTickets]);

  const handleOrderUpdated = (updatedOrder) => {
    setOrders((prev) => prev.map((o) => (o._id === updatedOrder._id ? updatedOrder : o)));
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
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Order cancelled successfully!');
        setOrders((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, status: 'cancelled' } : o))
        );
      } else {
        toast.error(data.message || 'Unable to cancel order');
      }
    } catch {
      toast.error('Network error while cancelling order');
    }
  };

  const handleSubmitOrderTicket = async (e, order, item) => {
    e.preventDefault();
    if (!token) {
      navigate('/login');
      return;
    }
    if (!orderQueryMessage.trim()) {
      toast.error('Please describe your issue');
      return;
    }
    setSubmittingOrderTicket(true);
    try {
      const res = await fetch(`${API_BASE_URL}/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_id: order._id,
          medicine_id: item.medicine_id,
          medicine_name: item.medicine_name,
          query_type: 'order',
          category: orderQueryTopic,
          subject: `${orderQueryTopic} (${item.medicine_name})`,
          message: orderQueryMessage.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Help query submitted! Track it under Recent Issues.');
        setOrderQueryMessage('');
        setTickets((prev) => [data.ticket, ...prev]);
        setSelectedItemTarget(null);
        setActiveTab(QUERY_TABS.RECENT);
      } else {
        toast.error(data.message || 'Failed to submit help query');
      }
    } catch {
      toast.error('Network error while submitting query');
    } finally {
      setSubmittingOrderTicket(false);
    }
  };

  const handleSubmitNonOrderTicket = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate('/login');
      return;
    }
    if (!nonOrderMessage.trim()) {
      toast.error('Please describe your issue');
      return;
    }
    setSubmittingNonOrderTicket(true);
    try {
      const res = await fetch(`${API_BASE_URL}/support/tickets`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query_type: 'non_order',
          category: nonOrderCategory,
          subject: nonOrderSubject.trim() || nonOrderCategory,
          message: nonOrderMessage.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Support request submitted!');
        setNonOrderSubject('');
        setNonOrderMessage('');
        setTickets((prev) => [data.ticket, ...prev]);
        setActiveTab(QUERY_TABS.RECENT);
      } else {
        toast.error(data.message || 'Failed to submit issue');
      }
    } catch {
      toast.error('Network error while submitting issue');
    } finally {
      setSubmittingNonOrderTicket(false);
    }
  };

  const handleToggleTicketStatus = async (ticket) => {
    const nextStatus = ticket.status === 'resolved' ? 'open' : 'resolved';
    try {
      const res = await fetch(`${API_BASE_URL}/support/tickets/${ticket._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Issue marked as ${nextStatus}`);
        setTickets((prev) => prev.map((t) => (t._id === ticket._id ? data.ticket : t)));
      } else {
        toast.error(data.message || 'Could not update issue status');
      }
    } catch {
      toast.error('Network error while updating issue');
    }
  };

  // Build recent purchase items prioritizing Delivered / Cancelled / Exchanged/Returned (newest first)
  const flattenedPurchaseItems = [];
  orders.forEach((order) => {
    (order.items || []).forEach((item, idx) => {
      const meta = getItemHelpStatusMeta(order, item);
      flattenedPurchaseItems.push({
        order,
        item,
        itemIndex: idx,
        meta,
      });
    });
  });

  const filteredPurchaseItems = flattenedPurchaseItems.filter(({ meta }) => {
    if (orderFilter === 'all') return true;
    return meta.key === orderFilter;
  });

  const selectedDetail = selectedItemTarget
    ? flattenedPurchaseItems.find(
        (entry) =>
          entry.order._id === selectedItemTarget.orderId &&
          entry.itemIndex === selectedItemTarget.itemIndex
      )
    : null;

  const filteredFaqs = FAQ_ITEMS.filter(
    (f) =>
      !faqSearch.trim() ||
      f.q.toLowerCase().includes(faqSearch.toLowerCase()) ||
      f.a.toLowerCase().includes(faqSearch.toLowerCase())
  );

  const openTicketCount = tickets.filter((t) => t.status !== 'resolved').length;

  return (
    <div className="hc-page">
      {/* Top Navbar */}
      <nav className="hc-navbar">
        <Link to="/" className="nav-logo">
          <img src="/img/logo.jpeg" alt="MediPulse Logo" />
          <span className="nav-logo-text">MediPulse</span>
        </Link>
        <div className="nav-links">
          <Link to="/" className="nav-link">Home</Link>
          <Link to="/about" className="nav-link">About</Link>
          <Link to="/doctors" className="nav-link">Doctor</Link>
          <Link to="/pharmacy" className="nav-link">Pharmacy</Link>
          <Link to="/contact" className="nav-link active">Contact</Link>
        </div>
        <div className="nav-actions">
          {token ? (
            <>
              <Link to="/user/dashboard" className="hc-dash-link">Dashboard</Link>
              <ProfileDropdown />
            </>
          ) : (
            <Link to="/login" className="hc-login-btn">Login</Link>
          )}
          <MobileNavMenu />
        </div>
      </nav>

      {/* Main Help Center Container */}
      <div className="hc-wrapper">
        {/* Header Strip matching reference layout */}
        <div className="hc-top-header">
          <div className="hc-title-block">
            <h1 className="hc-main-title">HELP CENTER</h1>
            <p className="hc-main-sub">We are here to help you</p>
          </div>

          <div className="hc-manage-card">
            <div className="hc-manage-left">
              <div className="hc-manage-icon">
                <ShoppingBag size={26} strokeWidth={1.6} />
              </div>
              <div>
                <div className="hc-manage-title">TRACK, CANCEL, RETURN/EXCHANGE</div>
                <div className="hc-manage-sub">Manage your purchases</div>
              </div>
            </div>
            <button
              type="button"
              className="hc-orders-btn"
              onClick={() => navigate(token ? '/my-orders' : '/login')}
            >
              ORDERS
            </button>
          </div>
        </div>

        {/* Two-Column Help Center Grid */}
        <div className="hc-grid">
          {/* Left Query Sidebar */}
          <aside className="hc-sidebar">
            <div className="hc-sidebar-group">
              <div className="hc-sidebar-label">SELECT QUERY TYPE</div>
              <button
                type="button"
                className={`hc-sidebar-item ${activeTab === QUERY_TABS.ORDERS ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(QUERY_TABS.ORDERS);
                  setSelectedItemTarget(null);
                }}
              >
                <span>Order Related Queries</span>
                <ChevronRight size={17} />
              </button>

              <button
                type="button"
                className={`hc-sidebar-item ${activeTab === QUERY_TABS.NON_ORDER ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(QUERY_TABS.NON_ORDER);
                  setSelectedItemTarget(null);
                }}
              >
                <span>Non-order Related Issues</span>
                <ChevronRight size={17} />
              </button>

              <button
                type="button"
                className={`hc-sidebar-item ${activeTab === QUERY_TABS.RECENT ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(QUERY_TABS.RECENT);
                  setSelectedItemTarget(null);
                }}
              >
                <span>
                  Recent Issues
                  {openTicketCount > 0 && (
                    <span className="hc-ticket-badge">{openTicketCount}</span>
                  )}
                </span>
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="hc-sidebar-divider" />

            <div className="hc-sidebar-group">
              <button
                type="button"
                className={`hc-sidebar-item ${activeTab === QUERY_TABS.FAQ ? 'active' : ''}`}
                onClick={() => {
                  setActiveTab(QUERY_TABS.FAQ);
                  setSelectedItemTarget(null);
                }}
              >
                <span>Frequently Asked Questions</span>
                <ChevronRight size={17} />
              </button>
            </div>

            <div className="hc-postal-footer">
              <span>Want to reach us old style? Here is our</span>{' '}
              <button
                type="button"
                className="hc-postal-link"
                onClick={() => setShowPostalModal(true)}
              >
                postal address
              </button>
            </div>
          </aside>

          {/* Right Dynamic Panel */}
          <main className="hc-main-panel">
            {/* TAB 1: ORDER RELATED QUERIES */}
            {activeTab === QUERY_TABS.ORDERS && (
              <>
                {!token ? (
                  <div className="hc-empty-box">
                    <ShoppingBag size={46} className="hc-empty-icon" />
                    <h3>Sign in to view your purchases</h3>
                    <p>
                      Log in to view your recent delivered, cancelled, or exchanged/returned orders and manage help requests in real time.
                    </p>
                    <button
                      type="button"
                      className="hc-primary-btn"
                      onClick={() => navigate('/login')}
                    >
                      <LogIn size={15} /> Log In Now
                    </button>
                  </div>
                ) : selectedDetail ? (
                  <div className="hc-selected-detail">
                    <button
                      type="button"
                      className="hc-back-link"
                      onClick={() => setSelectedItemTarget(null)}
                    >
                      <ArrowLeft size={15} /> Back to recent purchases
                    </button>

                    <div className="hc-detail-header-card">
                      <div className="hc-order-status-row">
                        <div className={`hc-status-badge-icon ${selectedDetail.meta.tone}`}>
                          {React.createElement(selectedDetail.meta.icon, { size: 18 })}
                        </div>
                        <div>
                          <div className={`hc-status-title ${selectedDetail.meta.tone}`}>
                            {selectedDetail.meta.label}
                          </div>
                          <div className="hc-status-date">{selectedDetail.meta.dateText}</div>
                        </div>
                      </div>

                      <div className="hc-detail-item-strip">
                        <img
                          src={selectedDetail.item.medicine_image || '/img/medicine_bottle.png'}
                          alt={selectedDetail.item.medicine_name}
                          className="hc-item-thumb"
                          onError={(e) => {
                            e.target.src = '/img/medicine_bottle.png';
                          }}
                        />
                        <div className="hc-item-info">
                          <div className="hc-item-brand">{selectedDetail.item.medicine_name}</div>
                          <div className="hc-item-sub">
                            {[
                              selectedDetail.item.strength,
                              selectedDetail.item.unit,
                              `Qty: ${selectedDetail.item.quantity}`,
                              `₹${Number(selectedDetail.item.subtotal ?? selectedDetail.item.price * selectedDetail.item.quantity).toFixed(2)}`,
                            ]
                              .filter(Boolean)
                              .join(' • ')}
                          </div>
                          <div className="hc-item-order-id">
                            Order ID: <code>{selectedDetail.order._id}</code>
                            {selectedDetail.item.expiry_date && (
                              <> • Exp: {formatGateDate(selectedDetail.item.expiry_date)}</>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Real-time Quick Purchase Actions */}
                      <div className="hc-detail-actions-bar">
                        {selectedDetail.order.status !== 'delivered' &&
                          selectedDetail.order.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="hc-secondary-btn danger"
                              onClick={() => handleCancelOrder(selectedDetail.order._id)}
                            >
                              <XCircle size={15} /> Cancel Order
                            </button>
                          )}
                        <button
                          type="button"
                          className="hc-secondary-btn"
                          onClick={() => navigate('/my-orders')}
                        >
                          <ShoppingBag size={15} /> Open in My Orders
                        </button>
                      </div>

                      {selectedDetail.order.status === 'delivered' && (
                        <div style={{ marginTop: 12 }}>
                          <OrderExchangeGate
                            orderId={selectedDetail.order._id}
                            itemIndex={selectedDetail.itemIndex}
                            item={selectedDetail.item}
                            orderStatus={selectedDetail.order.status}
                            deliveredAt={
                              selectedDetail.order.tracking?.delivered_at ||
                              selectedDetail.order.updatedAt ||
                              selectedDetail.order.placed_at
                            }
                            placedAt={selectedDetail.order.placed_at || selectedDetail.order.createdAt}
                            token={token}
                            onOrderUpdated={handleOrderUpdated}
                          />
                        </div>
                      )}
                    </div>

                    {/* Raise a Help Query for this item */}
                    <form
                      className="hc-ticket-form"
                      onSubmit={(e) =>
                        handleSubmitOrderTicket(e, selectedDetail.order, selectedDetail.item)
                      }
                    >
                      <h4>Need further assistance with this item?</h4>
                      <div className="hc-form-group">
                        <label>Issue Type</label>
                        <select
                          value={orderQueryTopic}
                          onChange={(e) => setOrderQueryTopic(e.target.value)}
                        >
                          {ORDER_QUERY_TOPICS.map((topic) => (
                            <option key={topic} value={topic}>
                              {topic}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="hc-form-group">
                        <label>Describe your issue</label>
                        <textarea
                          rows={3}
                          placeholder="Share details so our support team can resolve it quickly..."
                          value={orderQueryMessage}
                          onChange={(e) => setOrderQueryMessage(e.target.value)}
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="hc-primary-btn"
                        disabled={submittingOrderTicket}
                      >
                        <Send size={15} />
                        {submittingOrderTicket ? 'Submitting...' : 'Submit Help Request'}
                      </button>
                    </form>
                  </div>
                ) : (
                  <>
                    <div className="hc-panel-top-row">
                      <span className="hc-panel-heading">Select the item we can help you with</span>
                      <div className="hc-filter-pills">
                        {ORDER_FILTER_CHIPS.map((chip) => {
                          const count =
                            chip.key === 'all'
                              ? flattenedPurchaseItems.length
                              : flattenedPurchaseItems.filter((x) => x.meta.key === chip.key).length;
                          return (
                            <button
                              key={chip.key}
                              type="button"
                              className={`hc-filter-chip ${orderFilter === chip.key ? 'active' : ''}`}
                              onClick={() => setOrderFilter(chip.key)}
                            >
                              {chip.label} ({count})
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {ordersLoading ? (
                      <div className="hc-empty-box">
                        <Loader2 size={32} className="hc-spin" />
                        <p>Loading your recent orders…</p>
                      </div>
                    ) : filteredPurchaseItems.length === 0 ? (
                      <div className="hc-empty-box">
                        <ShoppingBag size={44} className="hc-empty-icon" />
                        <h3>No matching orders found</h3>
                        <p>
                          Your recent delivered, cancelled, exchanged, or returned purchases will appear here automatically.
                        </p>
                        <button
                          type="button"
                          className="hc-primary-btn"
                          onClick={() => navigate('/pharmacy')}
                        >
                          Browse Pharmacy
                        </button>
                      </div>
                    ) : (
                      <div className="hc-orders-list">
                        {filteredPurchaseItems.map(({ order, item, itemIndex, meta }) => {
                          const StatusIcon = meta.icon;
                          const itemDetails = [
                            item.strength,
                            item.unit,
                            `Qty: ${item.quantity}`,
                            `₹${Number(item.price || 0).toFixed(2)}`,
                          ]
                            .filter(Boolean)
                            .join(' • ');

                          return (
                            <div className="hc-order-card" key={`${order._id}-${itemIndex}`}>
                              <div className="hc-order-status-row">
                                <div className={`hc-status-badge-icon ${meta.tone}`}>
                                  <StatusIcon size={18} />
                                </div>
                                <div>
                                  <div className={`hc-status-title ${meta.tone}`}>{meta.label}</div>
                                  <div className="hc-status-date">{meta.dateText}</div>
                                </div>
                              </div>

                              <button
                                type="button"
                                className="hc-order-item-btn"
                                onClick={() =>
                                  setSelectedItemTarget({ orderId: order._id, itemIndex })
                                }
                              >
                                <img
                                  src={item.medicine_image || '/img/medicine_bottle.png'}
                                  alt={item.medicine_name}
                                  className="hc-item-thumb"
                                  onError={(e) => {
                                    e.target.src = '/img/medicine_bottle.png';
                                  }}
                                />
                                <div className="hc-item-info">
                                  <div className="hc-item-brand">{item.medicine_name}</div>
                                  <div className="hc-item-sub">{itemDetails}</div>
                                  {item.exchange_reason && (
                                    <div className="hc-item-exchange-note">
                                      Reason: {item.exchange_reason}
                                    </div>
                                  )}
                                </div>
                                <ChevronRight size={19} className="hc-item-arrow" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {/* TAB 2: NON-ORDER RELATED ISSUES */}
            {activeTab === QUERY_TABS.NON_ORDER && (
              <div className="hc-subpanel">
                <span className="hc-panel-heading">Non-order Related Issues</span>
                <p className="hc-subpanel-desc">
                  Need help with doctor consultations, video calls, `WELCOME10` coupons, or your account? Select a topic below.
                </p>

                <div className="hc-topic-chips">
                  {NON_ORDER_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`hc-topic-chip ${nonOrderCategory === cat ? 'active' : ''}`}
                      onClick={() => setNonOrderCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <form className="hc-ticket-form" onSubmit={handleSubmitNonOrderTicket}>
                  <div className="hc-form-group">
                    <label>Subject</label>
                    <input
                      type="text"
                      placeholder={`e.g. Help with ${nonOrderCategory}`}
                      value={nonOrderSubject}
                      onChange={(e) => setNonOrderSubject(e.target.value)}
                    />
                  </div>
                  <div className="hc-form-group">
                    <label>Message *</label>
                    <textarea
                      rows={4}
                      placeholder="Describe your question or issue in detail..."
                      value={nonOrderMessage}
                      onChange={(e) => setNonOrderMessage(e.target.value)}
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    className="hc-primary-btn"
                    disabled={submittingNonOrderTicket}
                  >
                    <Send size={15} />
                    {submittingNonOrderTicket ? 'Submitting...' : token ? 'Submit Issue' : 'Log In to Submit'}
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: RECENT ISSUES */}
            {activeTab === QUERY_TABS.RECENT && (
              <div className="hc-subpanel">
                <span className="hc-panel-heading">Recent Issues</span>
                {!token ? (
                  <div className="hc-empty-box">
                    <MessageSquare size={42} className="hc-empty-icon" />
                    <h3>Sign in to track your support issues</h3>
                    <button
                      type="button"
                      className="hc-primary-btn"
                      onClick={() => navigate('/login')}
                    >
                      <LogIn size={15} /> Log In
                    </button>
                  </div>
                ) : ticketsLoading ? (
                  <div className="hc-empty-box">
                    <Loader2 size={30} className="hc-spin" />
                    <p>Loading your recent issues…</p>
                  </div>
                ) : tickets.length === 0 ? (
                  <div className="hc-empty-box">
                    <MessageSquare size={42} className="hc-empty-icon" />
                    <h3>No recent issues</h3>
                    <p>Queries raised from Order Related Queries or Non-order Issues will appear here live.</p>
                  </div>
                ) : (
                  <div className="hc-tickets-list">
                    {tickets.map((ticket) => (
                      <div className="hc-ticket-card" key={ticket._id}>
                        <div className="hc-ticket-top">
                          <div>
                            <span className="hc-ticket-cat">{ticket.category}</span>
                            <h4 className="hc-ticket-subject">{ticket.subject || ticket.category}</h4>
                          </div>
                          <span className={`hc-ticket-status ${ticket.status}`}>
                            {ticket.status === 'resolved' ? 'Resolved' : 'Open'}
                          </span>
                        </div>
                        <p className="hc-ticket-msg">{ticket.message}</p>
                        <div className="hc-ticket-footer">
                          <span className="hc-ticket-meta">
                            {ticket.order_id ? `Order: ${ticket.order_id} • ` : ''}
                            {formatShortWeekdayDate(ticket.createdAt)}
                          </span>
                          <button
                            type="button"
                            className="hc-secondary-btn compact"
                            onClick={() => handleToggleTicketStatus(ticket)}
                          >
                            {ticket.status === 'resolved' ? 'Reopen Issue' : 'Mark Resolved'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: FREQUENTLY ASKED QUESTIONS */}
            {activeTab === QUERY_TABS.FAQ && (
              <div className="hc-subpanel">
                <span className="hc-panel-heading">Frequently Asked Questions</span>
                <div className="hc-faq-search">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder="Search FAQs (returns, coupon, orders, appointments)..."
                    value={faqSearch}
                    onChange={(e) => setFaqSearch(e.target.value)}
                  />
                </div>
                <div className="hc-faq-list">
                  {filteredFaqs.map((faq, idx) => {
                    const isOpen = openFaqIndex === idx;
                    return (
                      <div className="hc-faq-item" key={faq.q}>
                        <button
                          type="button"
                          className="hc-faq-q"
                          onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        >
                          <span>
                            <HelpCircle size={15} className="hc-faq-icon" /> {faq.q}
                          </span>
                          {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        {isOpen && <div className="hc-faq-a">{faq.a}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Postal Address Modal */}
      {showPostalModal && (
        <div className="hc-modal-overlay" onClick={() => setShowPostalModal(false)}>
          <div className="hc-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="hc-modal-head">
              <h3>MediPulse Postal &amp; Direct Contact</h3>
              <button
                type="button"
                className="hc-modal-close"
                onClick={() => setShowPostalModal(false)}
              >
                ×
              </button>
            </div>
            <div className="hc-modal-body">
              <div className="hc-postal-row">
                <MapPin size={18} className="hc-postal-icon" />
                <div>
                  <strong>MediPulse Healthcare Pvt. Ltd.</strong>
                  <p>
                    Plot 42, Sakchi Main Road, Bistupur Medical Enclave, Jamshedpur, Jharkhand - 831001, India
                  </p>
                </div>
              </div>
              <div className="hc-postal-row">
                <Phone size={18} className="hc-postal-icon" />
                <div>
                  <strong>24×7 Support Helpline</strong>
                  <p>+91 1800-102-9845</p>
                </div>
              </div>
              <div className="hc-postal-row">
                <Mail size={18} className="hc-postal-icon" />
                <div>
                  <strong>Email Support</strong>
                  <p>support@medipulse.in</p>
                </div>
              </div>
              <button
                type="button"
                className="hc-primary-btn"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    'MediPulse Healthcare Pvt. Ltd., Plot 42, Sakchi Main Road, Bistupur Medical Enclave, Jamshedpur, Jharkhand - 831001, India'
                  );
                  setCopiedPostal(true);
                  toast.success('Postal address copied!');
                  setTimeout(() => setCopiedPostal(false), 2000);
                }}
              >
                {copiedPostal ? <Check size={15} /> : <Copy size={15} />}
                {copiedPostal ? 'Copied!' : 'Copy Postal Address'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactUs;
