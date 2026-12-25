import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Home as HomeIcon,
  ArrowLeft,
  Truck,
  MapPin,
  Phone,
  Package,
  CheckCircle2,
  LogOut,
  Navigation,
  Search,
  ShieldCheck,
  KeyRound,
  Loader2,
  User,
  Banknote,
  CreditCard,
  X,
  ClipboardCheck,
  Box,
  Calendar,
  ChevronRight,
  Bell,
  TrendingUp,
  ListChecks,
  Menu,
  Wallet,
  Sun,
  Moon,
  RotateCcw,
  Camera,
  Upload,
  Send,
} from 'lucide-react';
import DeliveryRouteMapModal from '../components/DeliveryRouteMapModal';
import { getSavedTheme, applyTheme } from '../components/ProfileDropdown';
import { API_BASE_URL } from '../config/api';
import './DeliveryDashboard.css';

const API = API_BASE_URL;

const formatShortId = (id = '') => `#${String(id).slice(-6).toUpperCase()}`;

const formatDateTime = (dateValue) => {
  if (!dateValue) return null;
  try {
    return new Date(dateValue).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return null;
  }
};

const formatCompactDateTime = (dateValue) => {
  if (!dateValue) return null;
  try {
    return new Date(dateValue).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return null;
  }
};

const toDateKey = (dateValue) => {
  if (!dateValue) return 'unknown';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return 'unknown';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDateGroupHeading = (dateKey) => {
  if (!dateKey || dateKey === 'unknown') return 'Other Orders';
  const [y, m, d] = dateKey.split('-').map(Number);
  const groupDate = new Date(y, m - 1, d);
  const now = new Date();
  const todayKey = toDateKey(now);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);

  const formatted = groupDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  if (dateKey === todayKey) return `Today • ${formatted}`;
  if (dateKey === yesterdayKey) return `Yesterday • ${formatted}`;
  return formatted;
};

const CHANNEL_RANK = {
  pending: 0,
  paid: 0,
  packed: 1,
  processing: 1,
  shipped: 2,
  in_transit: 3,
  out_for_delivery: 4,
  delivered: 5,
};

const STATUS_META = {
  pending: { label: 'Awaiting Pack', cls: 'ready' },
  paid: { label: 'Awaiting Pack', cls: 'ready' },
  packed: { label: 'Packed (Pending)', cls: 'processing' },
  processing: { label: 'Packed (Pending)', cls: 'processing' },
  shipped: { label: 'Shipped', cls: 'shipped' },
  in_transit: { label: 'Proceed Further', cls: 'shipped' },
  out_for_delivery: { label: 'Out for Delivery', cls: 'out' },
  delivered: { label: 'Delivered', cls: 'delivered' },
  cancelled: { label: 'Cancelled', cls: 'cancelled' },
};

const DeliveryDashboard = () => {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [availableOrders, setAvailableOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMapOrder, setSelectedMapOrder] = useState(null);
  const [deliveredModalOrder, setDeliveredModalOrder] = useState(null);
  const [otpInputs, setOtpInputs] = useState({});
  const [placeInputs, setPlaceInputs] = useState({});
  const [otpLoading, setOtpLoading] = useState({});
  const [statusLoading, setStatusLoading] = useState({});
  const [acceptingId, setAcceptingId] = useState('');

  // Exchange & Return Live Camera / Proof / UPI Refund states
  const [upiInputs, setUpiInputs] = useState({});
  const [erBusyKey, setErBusyKey] = useState('');
  const [cameraModal, setCameraModal] = useState(null);
  const [capturedPreview, setCapturedPreview] = useState('');
  const [capturedFile, setCapturedFile] = useState(null);
  const [photoRecipient, setPhotoRecipient] = useState('pharmacist');
  const [cameraStreamActive, setCameraStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [proofZoomUrl, setProofZoomUrl] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Meesho Hub Navigation & Filters
  const [activeNav, setActiveNav] = useState('home'); // 'home' | 'orders' | 'otp' | 'payments'
  const [orderTab, setOrderTab] = useState('pending'); // 'pending' | 'shipped' | 'out_for_delivery' | 'delivered' | 'available' | 'all'
  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'today' | '7d' | 'custom'
  const [customDate, setCustomDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('all'); // 'all' | 'cod' | 'paid'
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [dpImgFailed, setDpImgFailed] = useState(false);
  const [theme, setTheme] = useState(() => getSavedTheme());

  useEffect(() => {
    const syncTheme = (e) => {
      setTheme(e?.detail || getSavedTheme());
    };
    window.addEventListener('medipulse-theme-change', syncTheme);
    return () => window.removeEventListener('medipulse-theme-change', syncTheme);
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(applyTheme(next));
  };

  const token = localStorage.getItem('deliveryToken');
  const deliveryBoy = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem('deliveryBoy') || '{}');
    } catch {
      return {};
    }
  }, []);

  useEffect(() => {
    if (!token) {
      navigate('/delivery-auth');
      return;
    }
    fetchOrders();
    const poll = setInterval(() => fetchOrders(), 8000);
    return () => clearInterval(poll);
  }, [token, navigate]);

  const fetchOrders = async () => {
    try {
      const [myRes, availRes] = await Promise.all([
        fetch(`${API}/delivery/my-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API}/delivery/available-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      const data = await myRes.json();
      const availData = await availRes.json().catch(() => ({ success: false }));

      if (data.success) {
        setOrders(data.orders || []);
        if (availData.success) {
          setAvailableOrders(availData.orders || []);
        }
      } else {
        if (myRes.status === 401 || myRes.status === 403) {
          toast.error('Session expired. Please log in again.');
          localStorage.removeItem('deliveryToken');
          localStorage.removeItem('deliveryBoy');
          navigate('/delivery-auth');
          return;
        }
        toast.error(data.message || 'Failed to load orders');
      }
    } catch {
      toast.error('Network error while fetching deliveries');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptPickup = async (orderId) => {
    setAcceptingId(orderId);
    try {
      const res = await fetch(`${API}/delivery/accept-order/${orderId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Pickup accepted!');
        setOrderTab('pending');
        await fetchOrders();
      } else {
        toast.error(data.message || 'Could not accept pickup');
      }
    } catch {
      toast.error('Network error while accepting pickup');
    } finally {
      setAcceptingId('');
    }
  };

  const updateChannelStatus = async (orderId, newStatus, placeText = '') => {
    const cleanPlace = typeof placeText === 'string' ? placeText.trim() : '';
    if (newStatus === 'in_transit' && !cleanPlace) {
      toast.error('Please enter the place name (e.g. Ranchi) before clicking Proceed Further');
      return;
    }
    if (newStatus === 'out_for_delivery' && !cleanPlace) {
      toast.error('Please enter the delivery place (e.g. Jamshedpur) for Out for Delivery');
      return;
    }

    const loadingKey = `${orderId}_${newStatus}`;
    setStatusLoading((prev) => ({ ...prev, [loadingKey]: true }));
    try {
      const res = await fetch(`${API}/delivery/update-status/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus, place: cleanPlace }),
      });
      const data = await res.json();
      if (data.success) {
        const msgMap = {
          shipped: cleanPlace ? `Shipped from ${cleanPlace}!` : 'Order marked as Shipped!',
          in_transit: `Updated: Reached ${cleanPlace}!`,
          out_for_delivery: `Out for Delivery in ${cleanPlace}! OTP window opened & code emailed to customer.`,
        };
        toast.success(msgMap[newStatus] || 'Delivery channel updated');
        setPlaceInputs((prev) => {
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
        await fetchOrders();
      } else {
        toast.error(data.message || 'Failed to update channel');
      }
    } catch {
      toast.error('Network error while updating delivery channel');
    } finally {
      setStatusLoading((prev) => ({ ...prev, [loadingKey]: false }));
    }
  };

  const handleVerifyOtp = async (order) => {
    const orderId = order._id;
    const enteredOtp = (otpInputs[orderId] || '').trim();
    if (!enteredOtp || enteredOtp.length !== 6) {
      toast.error('Please enter the 6-digit OTP from the customer');
      return;
    }

    setOtpLoading((prev) => ({ ...prev, [orderId]: true }));
    try {
      const res = await fetch(`${API}/delivery/verify-otp-deliver/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ otp: enteredOtp }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('OTP verified! Product delivered.');
        setOtpInputs((prev) => {
          const updated = { ...prev };
          delete updated[orderId];
          return updated;
        });
        const completedOrder = data.order
          ? {
              ...order,
              ...data.order,
              user_id: data.order.user_id?.first_name ? data.order.user_id : order.user_id,
              tracking: {
                ...(order.tracking || {}),
                ...(data.order.tracking || {}),
                delivered_at: data.order.tracking?.delivered_at || new Date().toISOString(),
              },
            }
          : {
              ...order,
              status: 'delivered',
              is_otp_verified: true,
              tracking: {
                ...(order.tracking || {}),
                delivered_at: new Date().toISOString(),
              },
            };
        setDeliveredModalOrder(completedOrder);
        await fetchOrders();
      } else {
        toast.error(data.message || 'Invalid OTP');
      }
    } catch {
      toast.error('Network error while verifying OTP');
    } finally {
      setOtpLoading((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('deliveryToken');
    localStorage.removeItem('deliveryBoy');
    navigate('/delivery-auth');
  };

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraStreamActive(false);
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  const startLiveCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live browser camera unavailable — please upload or capture using the photo button below.');
      return;
    }
    try {
      stopCameraStream();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraStreamActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      setCameraError('Camera access blocked or unavailable. Use "Upload / Phone Camera" below.');
    }
  };

  const openCameraProofModal = (order, itemIndex, item, stage, title) => {
    setCapturedPreview('');
    setCapturedFile(null);
    setPhotoRecipient('pharmacist');
    setCameraError('');
    setCameraModal({ order, itemIndex, item, stage, title });
    startLiveCamera();
  };

  const closeCameraProofModal = () => {
    stopCameraStream();
    setCameraModal(null);
    setCapturedPreview('');
    setCapturedFile(null);
    setCameraError('');
  };

  const handleCaptureFromVideo = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedPreview(dataUrl);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          setCapturedFile(new File([blob], `proof_${Date.now()}.jpg`, { type: 'image/jpeg' }));
        }
      },
      'image/jpeg',
      0.85
    );
    stopCameraStream();
  };

  const handleFilePickForProof = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCameraStream();
    setCapturedFile(file);
    const reader = new FileReader();
    reader.onload = () => setCapturedPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const submitExchangeReturnUpdate = async ({
    orderId,
    itemIndex,
    item,
    stage,
    photoFile = null,
    photoBase64 = '',
    sendTo = 'both',
    customerUpi = '',
  }) => {
    const key = `${orderId}_${itemIndex}_${stage}`;
    setErBusyKey(key);
    try {
      const formData = new FormData();
      formData.append('item_index', String(itemIndex));
      formData.append('medicine_id', String(item?.medicine_id || ''));
      formData.append('stage', stage);
      formData.append('send_to', sendTo);
      if (customerUpi) formData.append('customer_upi', customerUpi);
      if (photoFile) formData.append('photo', photoFile);
      else if (photoBase64) formData.append('photo_base64', photoBase64);

      const res = await fetch(`${API}/delivery/exchange-return/update/${orderId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Exchange / Return updated!');
        await fetchOrders();
        return true;
      } else {
        toast.error(data.message || 'Failed to update exchange / return');
        return false;
      }
    } catch {
      toast.error('Network error updating exchange / return');
      return false;
    } finally {
      setErBusyKey('');
    }
  };

  const handleConfirmSendProof = async (e) => {
    e.preventDefault();
    if (!cameraModal) return;
    if (!capturedPreview && !capturedFile) {
      toast.error('Please click or upload a live photo before sending');
      return;
    }
    const { order, itemIndex, item, stage } = cameraModal;
    const upiKey = `${order._id}_${itemIndex}`;
    const upiVal = upiInputs[upiKey] ?? item?.exchange_customer_upi ?? '';
    const ok = await submitExchangeReturnUpdate({
      orderId: order._id,
      itemIndex,
      item,
      stage,
      photoFile: capturedFile,
      photoBase64: capturedFile ? '' : capturedPreview,
      sendTo: photoRecipient,
      customerUpi: upiVal,
    });
    if (ok) closeCameraProofModal();
  };

  // Categorized order buckets
  const pendingOrders = useMemo(
    () => orders.filter((o) => ['packed', 'processing'].includes(o.status)),
    [orders]
  );
  const shippedOrders = useMemo(
    () => orders.filter((o) => o.status === 'shipped'),
    [orders]
  );
  const inTransitOrders = useMemo(
    () => orders.filter((o) => o.status === 'in_transit'),
    [orders]
  );
  const outOrders = useMemo(
    () => orders.filter((o) => o.status === 'out_for_delivery'),
    [orders]
  );
  const deliveredOrders = useMemo(
    () => orders.filter((o) => o.status === 'delivered'),
    [orders]
  );
  const exchangeReturnOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          Array.isArray(o.items) &&
          o.items.some((it) => ['requested', 'approved', 'completed'].includes(it.exchange_status))
      ),
    [orders]
  );
  const activeOrdersCount =
    pendingOrders.length + shippedOrders.length + inTransitOrders.length + outOrders.length;

  // COD & Payment stats
  const pendingCodOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status !== 'delivered' &&
          o.status !== 'cancelled' &&
          o.payment_mode === 'COD' &&
          o.payment_status !== 'paid'
      ),
    [orders]
  );
  const pendingCodTotal = useMemo(
    () => pendingCodOrders.reduce((s, o) => s + Number(o.grand_total || 0), 0),
    [pendingCodOrders]
  );
  const collectedCodTotal = useMemo(
    () =>
      deliveredOrders
        .filter((o) => o.payment_mode === 'COD')
        .reduce((s, o) => s + Number(o.grand_total || 0), 0),
    [deliveredOrders]
  );
  const prepaidTotal = useMemo(
    () =>
      orders
        .filter((o) => o.payment_mode !== 'COD' && o.status !== 'cancelled')
        .reduce((s, o) => s + Number(o.grand_total || 0), 0),
    [orders]
  );

  // Daily Delivery Insights chart series (last 7 distinct order dates from orders, sorted ascending)
  const chartPoints = useMemo(() => {
    const countsByDate = new Map();
    orders.forEach((o) => {
      const k = toDateKey(o.placed_at || o.createdAt);
      if (k === 'unknown') return;
      countsByDate.set(k, (countsByDate.get(k) || 0) + 1);
    });
    const keys = Array.from(countsByDate.keys()).sort().slice(-7);
    if (keys.length === 0) return [];
    const maxVal = Math.max(...keys.map((k) => countsByDate.get(k)), 1);
    return keys.map((k) => {
      const [y, m, d] = k.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      const count = countsByDate.get(k);
      return { dateKey: k, label, count, maxVal };
    });
  }, [orders]);

  // Date-grouped filtered table rows for Orders / OTP Handover
  const groupedOrders = useMemo(() => {
    let list = orders;
    if (activeNav === 'otp') {
      list = outOrders;
    } else {
      if (orderTab === 'pending') list = pendingOrders;
      else if (orderTab === 'shipped') list = shippedOrders;
      else if (orderTab === 'in_transit') list = inTransitOrders;
      else if (orderTab === 'out_for_delivery') list = outOrders;
      else if (orderTab === 'delivered') list = deliveredOrders;
      else if (orderTab === 'exchange_return') list = exchangeReturnOrders;
      else if (orderTab === 'available') list = availableOrders;
      else list = orders;
    }

    const todayKey = toDateKey(new Date());
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    if (dateFilter === 'today') {
      list = list.filter((o) => toDateKey(o.placed_at || o.createdAt) === todayKey);
    } else if (dateFilter === '7d') {
      list = list.filter((o) => {
        const dt = new Date(o.placed_at || o.createdAt);
        return !Number.isNaN(dt.getTime()) && dt >= sevenDaysAgo;
      });
    } else if (dateFilter === 'custom' && customDate) {
      list = list.filter((o) => toDateKey(o.placed_at || o.createdAt) === customDate);
    }

    if (paymentFilter === 'cod') {
      list = list.filter((o) => o.payment_mode === 'COD');
    } else if (paymentFilter === 'paid') {
      list = list.filter((o) => o.payment_mode !== 'COD' || o.payment_status === 'paid');
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((o) => {
        const recipientName = (
          o.delivery_address?.recipient_name ||
          `${o.user_id?.first_name || ''} ${o.user_id?.last_name || ''}`
        ).toLowerCase();
        const phone = String(o.delivery_address?.phone || o.user_id?.phone || '').toLowerCase();
        const address = `${o.delivery_address?.street || ''} ${o.delivery_address?.city || ''} ${o.delivery_address?.zip_code || ''}`.toLowerCase();
        const orderId = String(o._id || '').toLowerCase();
        return (
          recipientName.includes(q) ||
          phone.includes(q) ||
          address.includes(q) ||
          orderId.includes(q)
        );
      });
    }

    const sorted = [...list].sort(
      (a, b) => new Date(b.placed_at || b.createdAt || 0) - new Date(a.placed_at || a.createdAt || 0)
    );

    const groups = [];
    const map = new Map();
    sorted.forEach((order) => {
      const key = toDateKey(order.placed_at || order.createdAt);
      if (!map.has(key)) {
        const grp = { dateKey: key, label: formatDateGroupHeading(key), items: [] };
        map.set(key, grp);
        groups.push(grp);
      }
      map.get(key).items.push(order);
    });
    return groups;
  }, [
    activeNav,
    orders,
    pendingOrders,
    shippedOrders,
    inTransitOrders,
    outOrders,
    deliveredOrders,
    exchangeReturnOrders,
    availableOrders,
    orderTab,
    dateFilter,
    customDate,
    paymentFilter,
    searchQuery,
  ]);

  const partnerName = `${deliveryBoy.first_name || 'Partner'} ${deliveryBoy.last_name || ''}`.trim();

  const openOrdersWithTab = (tabKey) => {
    setOrderTab(tabKey);
    setActiveNav('orders');
    setMobileSidebarOpen(false);
  };

  const renderDateWiseOrdersTable = (groups, isAvailableMode = false) => {
    if (loading) {
      return (
        <div className="mh-empty-state">
          <Loader2 size={30} className="spin text-teal" />
          <h3>Loading deliveries...</h3>
          <p>Syncing orders from MediPulse Hub.</p>
        </div>
      );
    }

    if (groups.length === 0) {
      return (
        <div className="mh-empty-state">
          <Package size={32} className="text-teal" />
          <h3>No orders in this section</h3>
          <p>
            {isAvailableMode
              ? 'No unassigned pickups waiting right now.'
              : 'Try switching tabs or clearing your date/search filters.'}
          </p>
          {(searchQuery || dateFilter !== 'all' || paymentFilter !== 'all') && (
            <button
              type="button"
              className="mh-reset-btn"
              onClick={() => {
                setDateFilter('all');
                setCustomDate('');
                setPaymentFilter('all');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="mh-table-card">
        <div className="mh-table-wrap">
          <table className="mh-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer &amp; Address</th>
                <th>Items &amp; Payment</th>
                <th>
                  {activeNav === 'orders' && orderTab === 'exchange_return'
                    ? 'Exchange & Return (QC & UPI Refund)'
                    : 'Delivery Channels (Date & Time)'}
                </th>
                <th>Action &amp; Map</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <React.Fragment key={group.dateKey}>
                  <tr className="mh-date-divider-row">
                    <td colSpan={5}>
                      <div className="mh-date-divider-inner">
                        <span className="mh-date-label">
                          <Calendar size={13} />
                          <span>{group.label}</span>
                        </span>
                        <span className="mh-date-count">
                          {group.items.length} {group.items.length === 1 ? 'order' : 'orders'}
                        </span>
                      </div>
                    </td>
                  </tr>

                  {group.items.map((order) => {
                    const isDelivered = order.status === 'delivered';
                    const isOut = order.status === 'out_for_delivery';
                    const isCod =
                      order.payment_mode === 'COD' && order.payment_status !== 'paid';
                    const rank = CHANNEL_RANK[order.status] ?? 0;
                    const statusInfo = STATUS_META[order.status] || STATUS_META.pending;

                    const recipientName =
                      order.delivery_address?.recipient_name?.trim() ||
                      `${order.user_id?.first_name || ''} ${order.user_id?.last_name || ''}`.trim() ||
                      'Customer';
                    const customerPhone =
                      order.delivery_address?.phone || order.user_id?.phone || '';
                    const addressLine = [
                      order.delivery_address?.street,
                      order.delivery_address?.city,
                      order.delivery_address?.state,
                      order.delivery_address?.zip_code,
                    ]
                      .filter(Boolean)
                      .join(', ');

                    const itemSummary =
                      Array.isArray(order.items) && order.items.length > 0
                        ? order.items
                            .slice(0, 2)
                            .map((it) => `${it.quantity}× ${it.medicine_name}`)
                            .join(', ') +
                          (order.items.length > 2 ? ` +${order.items.length - 2} more` : '')
                        : `${order.total_items || 1} item(s)`;

                    const transitHistory = Array.isArray(order.tracking?.transit_history)
                      ? order.tracking.transit_history
                      : [];
                    const currentPlace = placeInputs[order._id] || '';
                    const isPackedPending = ['packed', 'processing'].includes(order.status);
                    const isShippedStage = order.status === 'shipped';
                    const isInTransitStage = order.status === 'in_transit';

                    return (
                      <tr key={order._id} className="mh-table-row">
                        <td className="td-order">
                          <div className="td-order-id">{formatShortId(order._id)}</div>
                          <span className={`mh-status-pill ${statusInfo.cls}`}>
                            {statusInfo.label}
                          </span>
                          <div className="td-placed-time">
                            {formatCompactDateTime(order.placed_at || order.createdAt)}
                          </div>
                        </td>

                        <td className="td-customer">
                          <div className="td-cust-head">
                            <strong>{recipientName}</strong>
                            {customerPhone && (
                              <a href={`tel:${customerPhone}`} className="td-call-link">
                                <Phone size={11} />
                                <span>{customerPhone}</span>
                              </a>
                            )}
                          </div>
                          <div className="td-address">
                            <MapPin size={12} className="pin-marker" />
                            <span>{addressLine || 'Customer delivery address'}</span>
                          </div>
                        </td>

                        <td className="td-items">
                          <div className="td-item-list" title={itemSummary}>
                            <span>{itemSummary}</span>
                          </div>
                          <span className={`pay-pill ${isCod ? 'cod' : 'paid'}`}>
                            {isCod ? <Banknote size={12} /> : <CreditCard size={12} />}
                            <span>
                              {isCod
                                ? `COD ₹${Number(order.grand_total || 0).toFixed(0)}`
                                : `Paid ₹${Number(order.grand_total || 0).toFixed(0)}`}
                            </span>
                          </span>
                        </td>

                        <td className="td-channels">
                          {activeNav === 'orders' && orderTab === 'exchange_return' ? (
                            (() => {
                              const erItems = (order.items || [])
                                .map((it, idx) => ({ item: it, idx }))
                                .filter(({ item }) => ['requested', 'approved', 'completed'].includes(item.exchange_status));

                              return (
                                <div className="er-cell-stack">
                                  {erItems.map(({ item, idx }) => {
                                    const isReturn = item.exchange_type === 'return';
                                    const stage = item.exchange_stage || 'requested';
                                    const ts = item.exchange_stage_timestamps || {};
                                    const upiKey = `${order._id}_${idx}`;
                                    const upiValue = upiInputs[upiKey] ?? item.exchange_customer_upi ?? '';

                                    // Exchange Flow:
                                    // 1. Delivery Partner picks up old item + sends photo to Pharmacist (pickup_photo_sent)
                                    // 2. Pharmacist approves New Medicine (new_medicine_approved)
                                    // 3. Delivery Partner delivers New Medicine (exchange_delivered / completed)
                                    const exPickupPhotoSent = Boolean(item.exchange_pickup_photo) || ['pickup_photo_sent', 'pickup_completed', 'new_medicine_approved', 'approved_by_pharmacist', 'exchange_delivered', 'completed'].includes(stage);
                                    const exApprovedByPharm = stage === 'new_medicine_approved' || stage === 'approved_by_pharmacist' || item.exchange_status === 'approved' || item.exchange_status === 'completed';
                                    const exDeliveredDone = stage === 'exchange_delivered' || item.exchange_status === 'completed';

                                    // Return Flow:
                                    // 1. Customer uploads user photo + UPI, Delivery Partner does Return Pickup + sends photo to Pharmacist (return_picked_up)
                                    // 2. Pharmacist sees photos & approves UPI Refund (upi_refund_initiated / completed)
                                    const retPickupDone = Boolean(ts.pickup_at) || ['return_picked_up', 'upi_refund_initiated', 'completed'].includes(stage);
                                    const upiRefundDone = item.exchange_refund_status === 'completed' || stage === 'upi_refund_initiated' || Boolean(ts.refunded_at);

                                    return (
                                      <div key={`${order._id}_er_${idx}`} className={`er-card ${isReturn ? 'return' : 'exchange'}`}>
                                        <div className="er-card-head">
                                          <div className="er-head-row">
                                            <span className={`er-type-badge ${isReturn ? 'return' : 'exchange'}`}>
                                              <RotateCcw size={10} />
                                              <span>{isReturn ? 'Return • UPI Refund' : 'Exchange Goods'}</span>
                                            </span>
                                            {item.exchange_status === 'completed' && (
                                              <span className="er-done-chip">Completed ✓</span>
                                            )}
                                          </div>
                                          <span className="er-item-title">{item.medicine_name} (×{item.quantity})</span>
                                        </div>

                                        {item.exchange_reason && (
                                          <div className="er-reason">{item.exchange_reason}</div>
                                        )}

                                        {!isReturn ? (
                                          <div className="er-amazon-grid">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openCameraProofModal(
                                                  order,
                                                  idx,
                                                  item,
                                                  'pickup_photo_sent',
                                                  'Pickup Image — Click & Send to Pharmacist'
                                                )
                                              }
                                              className={`er-tile-btn ${exPickupPhotoSent ? 'done' : 'next'}`}
                                            >
                                              <span className="er-tile-top">
                                                <Camera size={12} />
                                                <span>a) Pickup &amp; Send Pic</span>
                                              </span>
                                              <span className="er-tile-sub">
                                                {exPickupPhotoSent
                                                  ? 'Sent to Pharmacist ✓'
                                                  : 'Send Image to Pharmacist'}
                                              </span>
                                            </button>

                                            <button
                                              type="button"
                                              disabled={!exApprovedByPharm && !exDeliveredDone}
                                              style={!exApprovedByPharm && !exDeliveredDone ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                                              onClick={() =>
                                                openCameraProofModal(
                                                  order,
                                                  idx,
                                                  item,
                                                  'exchange_delivered',
                                                  'Deliver New Medicine — Handover Photo'
                                                )
                                              }
                                              className={`er-tile-btn ${exDeliveredDone ? 'done' : exApprovedByPharm ? 'next' : ''}`}
                                            >
                                              <span className="er-tile-top">
                                                <CheckCircle2 size={12} />
                                                <span>b) Deliver New Medicine</span>
                                              </span>
                                              <span className="er-tile-sub">
                                                {exDeliveredDone
                                                  ? formatCompactDateTime(ts.delivered_at) || 'New Medicine Delivered ✓'
                                                  : exApprovedByPharm
                                                  ? 'Approved! Click Pic & Deliver'
                                                  : 'Awaiting Pharmacist Approval'}
                                              </span>
                                            </button>
                                          </div>
                                        ) : (
                                          <div className="er-steps-list">
                                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                              <input
                                                type="text"
                                                placeholder="Customer UPI ID (optional if entered)"
                                                value={upiValue}
                                                onChange={(e) =>
                                                  setUpiInputs((prev) => ({ ...prev, [upiKey]: e.target.value }))
                                                }
                                                className="er-upi-input"
                                              />
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openCameraProofModal(
                                                    order,
                                                    idx,
                                                    item,
                                                    'return_picked_up',
                                                    'Return Pickup — Click Photo & Send to Pharmacist'
                                                  )
                                                }
                                                className={`er-tile-btn ${retPickupDone ? 'done' : 'next'}`}
                                              >
                                                <span className="er-tile-top">
                                                  <Camera size={12} />
                                                  <span>Pickup &amp; Send Photo to Pharmacist</span>
                                                </span>
                                                <span className="er-tile-sub">
                                                  {retPickupDone
                                                    ? 'Sent to Pharmacist ✓'
                                                    : 'Click Pic & Send to Pharmacist'}
                                                </span>
                                              </button>
                                            </div>

                                            {upiRefundDone ? (
                                              <div className="er-upi-done">
                                                <CheckCircle2 size={13} />
                                                <span>
                                                  Pharmacist Approved UPI Refund ₹{Number(item.exchange_refund_amount || item.subtotal || 0).toFixed(0)} → {item.exchange_customer_upi}
                                                </span>
                                              </div>
                                            ) : (
                                              <div className="er-upi-row" style={{ justifyContent: 'space-between', padding: '6px 9px' }}>
                                                <span style={{ fontSize: 11, fontWeight: 700, color: '#b45309' }}>
                                                  {retPickupDone ? 'Awaiting Pharmacist UPI Approval' : 'Pickup first → Pharmacist approves UPI'}
                                                </span>
                                              </div>
                                            )}
                                          </div>
                                        )}

                                        {(item.exchange_user_photo || item.exchange_pickup_photo || item.exchange_delivered_photo) && (
                                          <div className="er-proof-thumbs">
                                            {item.exchange_user_photo && (
                                              <button type="button" className="er-thumb-btn" onClick={() => setProofZoomUrl(item.exchange_user_photo)}>
                                                <img src={item.exchange_user_photo} alt="User condition" />
                                                <span>User Pic</span>
                                              </button>
                                            )}
                                            {item.exchange_pickup_photo && (
                                              <button type="button" className="er-thumb-btn" onClick={() => setProofZoomUrl(item.exchange_pickup_photo)}>
                                                <img src={item.exchange_pickup_photo} alt="Pickup QC" />
                                                <span>Pickup Pic</span>
                                              </button>
                                            )}
                                            {item.exchange_delivered_photo && (
                                              <button type="button" className="er-thumb-btn" onClick={() => setProofZoomUrl(item.exchange_delivered_photo)}>
                                                <img src={item.exchange_delivered_photo} alt="New medicine" />
                                                <span>Delivered Pic</span>
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })()
                          ) : isAvailableMode ? (
                            <button
                              type="button"
                              onClick={() => handleAcceptPickup(order._id)}
                              disabled={acceptingId === order._id}
                              className="btn-accept-pickup"
                            >
                              {acceptingId === order._id ? (
                                <>
                                  <Loader2 size={14} className="spin" />
                                  <span>Accepting...</span>
                                </>
                              ) : (
                                <>
                                  <Truck size={14} />
                                  <span>Accept Pickup</span>
                                </>
                              )}
                            </button>
                          ) : (
                            <div className="td-workflow-box">
                              {/* Recorded Timeline Chips */}
                              <div className="td-stage-trail">
                                <span className={`td-trail-chip ${rank >= 1 ? 'done' : ''}`}>
                                  <ClipboardCheck size={11} />
                                  <span>
                                    Packed{order.tracking?.packed_at ? ` • ${formatCompactDateTime(order.tracking.packed_at)}` : ''}
                                  </span>
                                </span>

                                {(rank >= 2 || order.tracking?.shipped_at) && (
                                  <span className="td-trail-chip done">
                                    <Box size={11} />
                                    <span>
                                      Shipped{order.tracking?.shipped_place ? ` (${order.tracking.shipped_place})` : ''}
                                      {order.tracking?.shipped_at ? ` • ${formatCompactDateTime(order.tracking.shipped_at)}` : ''}
                                    </span>
                                  </span>
                                )}

                                {transitHistory
                                  .filter((t) => t.stage === 'in_transit')
                                  .map((t, i) => (
                                    <span key={i} className="td-trail-chip transit">
                                      <MapPin size={11} />
                                      <span>
                                        {t.place} • {formatCompactDateTime(t.timestamp)}
                                      </span>
                                    </span>
                                  ))}

                                {order.tracking?.in_transit_place &&
                                  transitHistory.filter((t) => t.stage === 'in_transit').length === 0 && (
                                    <span className="td-trail-chip transit">
                                      <MapPin size={11} />
                                      <span>
                                        {order.tracking.in_transit_place}
                                        {order.tracking.in_transit_at ? ` • ${formatCompactDateTime(order.tracking.in_transit_at)}` : ''}
                                      </span>
                                    </span>
                                  )}

                                {(rank >= 4 || order.tracking?.out_for_delivery_at) && (
                                  <span className="td-trail-chip out">
                                    <Truck size={11} />
                                    <span>
                                      Out for Delivery
                                      {order.tracking?.out_for_delivery_place ? ` (${order.tracking.out_for_delivery_place})` : ''}
                                      {order.tracking?.out_for_delivery_at ? ` • ${formatCompactDateTime(order.tracking.out_for_delivery_at)}` : ''}
                                    </span>
                                  </span>
                                )}

                                {isDelivered && (
                                  <span className="td-trail-chip delivered">
                                    <CheckCircle2 size={11} />
                                    <span>
                                      Delivered • {formatCompactDateTime(order.tracking?.delivered_at) || 'Verified'}
                                    </span>
                                  </span>
                                )}
                              </div>

                              {/* Interactive Next-Step Controls */}
                              {isPackedPending && (
                                <div className="td-place-action-row">
                                  <input
                                    type="text"
                                    placeholder="Dispatch place (optional, e.g. Delhi)"
                                    value={currentPlace}
                                    onChange={(e) =>
                                      setPlaceInputs((prev) => ({ ...prev, [order._id]: e.target.value }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        updateChannelStatus(order._id, 'shipped', currentPlace);
                                      }
                                    }}
                                    className="td-place-input"
                                  />
                                  <button
                                    type="button"
                                    disabled={Boolean(statusLoading[`${order._id}_shipped`])}
                                    onClick={() => updateChannelStatus(order._id, 'shipped', currentPlace)}
                                    className="td-step-btn ship"
                                  >
                                    {statusLoading[`${order._id}_shipped`] ? (
                                      <Loader2 size={12} className="spin" />
                                    ) : (
                                      <Box size={12} />
                                    )}
                                    <span>Move Forward → Ship</span>
                                  </button>
                                </div>
                              )}

                              {(isShippedStage || isInTransitStage) && (
                                <div className="td-place-action-col">
                                  <input
                                    type="text"
                                    placeholder={
                                      isShippedStage
                                        ? 'Enter place (e.g. Ranchi) & click Proceed Further'
                                        : 'Next place (e.g. Ranchi or Jamshedpur)'
                                    }
                                    value={currentPlace}
                                    onChange={(e) =>
                                      setPlaceInputs((prev) => ({ ...prev, [order._id]: e.target.value }))
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        updateChannelStatus(
                                          order._id,
                                          isShippedStage ? 'in_transit' : 'out_for_delivery',
                                          currentPlace
                                        );
                                      }
                                    }}
                                    className="td-place-input"
                                  />
                                  <div className="td-place-btns">
                                    <button
                                      type="button"
                                      disabled={Boolean(statusLoading[`${order._id}_in_transit`])}
                                      onClick={() => updateChannelStatus(order._id, 'in_transit', currentPlace)}
                                      className="td-step-btn transit"
                                    >
                                      {statusLoading[`${order._id}_in_transit`] ? (
                                        <Loader2 size={12} className="spin" />
                                      ) : (
                                        <ChevronRight size={12} />
                                      )}
                                      <span>Proceed Further</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={Boolean(statusLoading[`${order._id}_out_for_delivery`])}
                                      onClick={() => updateChannelStatus(order._id, 'out_for_delivery', currentPlace)}
                                      className="td-step-btn out"
                                    >
                                      {statusLoading[`${order._id}_out_for_delivery`] ? (
                                        <Loader2 size={12} className="spin" />
                                      ) : (
                                        <Truck size={12} />
                                      )}
                                      <span>Out for Delivery</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="td-actions">
                          <div className="td-actions-stack">
                            {!isAvailableMode && isOut && (
                              <div className="td-otp-row" title={order.user_id?.email ? `OTP sent to ${order.user_id.email}` : ''}>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  placeholder="Enter OTP"
                                  value={otpInputs[order._id] || ''}
                                  onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '');
                                    setOtpInputs((prev) => ({ ...prev, [order._id]: val }));
                                  }}
                                  className="td-otp-input"
                                  aria-label="Enter 6-digit customer OTP"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleVerifyOtp(order)}
                                  disabled={otpLoading[order._id]}
                                  className="td-otp-btn"
                                >
                                  {otpLoading[order._id] ? (
                                    <Loader2 size={13} className="spin" />
                                  ) : (
                                    <ShieldCheck size={13} />
                                  )}
                                  <span>Verify</span>
                                </button>
                              </div>
                            )}

                            {!isAvailableMode && isDelivered && (
                              <span className="td-delivered-badge">
                                <CheckCircle2 size={12} />
                                <span>
                                  {formatCompactDateTime(order.tracking?.delivered_at) || 'Verified'}
                                </span>
                              </span>
                            )}

                            <button
                              type="button"
                              onClick={() => setSelectedMapOrder(order)}
                              className="mh-map-btn"
                            >
                              <Navigation size={12} />
                              <span>Route Map</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="mh-shell">
      <Toaster position="top-center" containerStyle={{ top: 20 }} />

      {/* Signature MediPulse Ambient Background Blobs */}
      <div className="mh-blob mh-blob-1" aria-hidden="true" />
      <div className="mh-blob mh-blob-2" aria-hidden="true" />

      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="mh-sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left MediPulse White Glass Sidebar */}
      <aside className={`mh-sidebar ${mobileSidebarOpen ? 'open' : ''}`}>
        <div className="mh-sidebar-top">
          <div className="mh-brand-row">
            <Link to="/" className="mh-brand-link">
              <img src="/img/logo.jpeg" alt="MediPulse Logo" className="mh-brand-logo" />
              <div className="mh-brand-text">
                <strong>MEDIPULSE</strong>
                <span>Delivery Partner</span>
              </div>
            </Link>
            <button
              type="button"
              className="mh-mobile-close"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mh-partner-box">
            <div className="mh-partner-avatar">
              {deliveryBoy.profile_img && !dpImgFailed && (deliveryBoy.dp_activated || deliveryBoy.approval_status === 'approved') ? (
                <img
                  src={deliveryBoy.profile_img}
                  alt={partnerName}
                  className="mh-partner-dp-img"
                  onError={() => setDpImgFailed(true)}
                />
              ) : (
                <User size={16} />
              )}
            </div>
            <div className="mh-partner-info">
              <span className="mh-partner-name">{partnerName}</span>
              <span className="mh-partner-veh">
                {deliveryBoy.vehicle_number || 'Fleet Partner'}
              </span>
            </div>
          </div>
        </div>

        <nav className="mh-nav" aria-label="Delivery Hub Navigation">
          <button
            type="button"
            className={`mh-nav-item ${activeNav === 'home' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('home');
              setMobileSidebarOpen(false);
            }}
          >
            <HomeIcon size={17} />
            <span>Overview</span>
          </button>

          <div className="mh-nav-section-label">Deliveries</div>

          <button
            type="button"
            className={`mh-nav-item ${activeNav === 'orders' && orderTab !== 'available' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('orders');
              if (orderTab === 'available') setOrderTab('pending');
              setMobileSidebarOpen(false);
            }}
          >
            <Package size={17} />
            <span>Orders</span>
            {activeOrdersCount > 0 && (
              <span className="mh-nav-badge teal">{activeOrdersCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`mh-nav-item ${activeNav === 'otp' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('otp');
              setMobileSidebarOpen(false);
            }}
          >
            <KeyRound size={17} />
            <span>OTP Verification</span>
            {outOrders.length > 0 && (
              <span className="mh-nav-badge amber">{outOrders.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`mh-nav-item ${
              activeNav === 'orders' && orderTab === 'exchange_return' ? 'active' : ''
            }`}
            onClick={() => openOrdersWithTab('exchange_return')}
          >
            <RotateCcw size={17} />
            <span>Exchange &amp; Return</span>
            {exchangeReturnOrders.filter((o) => (o.items || []).some((it) => it.exchange_status !== 'completed' && it.exchange_status !== 'rejected')).length > 0 && (
              <span className="mh-nav-badge amber">
                {exchangeReturnOrders.filter((o) => (o.items || []).some((it) => it.exchange_status !== 'completed' && it.exchange_status !== 'rejected')).length}
              </span>
            )}
          </button>

          <button
            type="button"
            className={`mh-nav-item ${
              activeNav === 'orders' && orderTab === 'available' ? 'active' : ''
            }`}
            onClick={() => openOrdersWithTab('available')}
          >
            <Truck size={17} />
            <span>Available Pickups</span>
            {availableOrders.length > 0 && (
              <span className="mh-nav-badge outline">{availableOrders.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`mh-nav-item ${activeNav === 'payments' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('payments');
              setMobileSidebarOpen(false);
            }}
          >
            <Wallet size={17} />
            <span>COD &amp; Payments</span>
          </button>
        </nav>

        <div className="mh-sidebar-footer">
          <Link to="/" className="mh-home-link">
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>

          <button type="button" onClick={handleLogout} className="mh-logout-btn">
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="mh-main">
        {/* Top Mobile/Desktop Action Bar */}
        <header className="mh-topbar">
          <div className="mh-topbar-left">
            <button
              type="button"
              className="mh-hamburger-btn"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="mh-topbar-title-box">
              <h1 className="mh-page-heading">
                {activeNav === 'home' ? (
                  <>Welcome back, <span className="mh-heading-accent">{partnerName}</span>!</>
                ) : activeNav === 'orders' ? (
                  'Orders & Deliveries'
                ) : activeNav === 'otp' ? (
                  'OTP Handover Verification'
                ) : (
                  'COD & Payments Summary'
                )}
              </h1>
              <p className="mh-page-sub">
                {activeNav === 'home' && 'Track your assigned deliveries, update channels, and complete OTP handovers.'}
                {activeNav === 'orders' && 'Update delivery channels date-wise: Processing → Shipped → Out for Delivery → Verified'}
                {activeNav === 'otp' && 'Verify customer 6-digit email OTP at doorstep to mark orders delivered'}
                {activeNav === 'payments' && 'Overview of COD cash to collect, collected cash, and prepaid deliveries'}
              </p>
            </div>
          </div>

          <div className="mh-topbar-actions">
            <button
              type="button"
              onClick={handleToggleTheme}
              className="mh-theme-btn"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        {/* SECTION 1: HOME OVERVIEW (Meesho Hub Screenshot 1 Layout) */}
        {activeNav === 'home' && (
          <div className="mh-content-stack">
            {/* Dispatch Protocol Notice Banner */}
            <div className="mh-notice-banner">
              <Bell size={16} className="notice-icon" />
              <span>
                <strong>Delivery Standard:</strong> Update channels in sequence (Processing → Shipped → Out for Delivery), collect COD cash if applicable, and verify the customer&apos;s 6-digit OTP on handover.
              </span>
            </div>

            {/* To Do List Card */}
            <section className="mh-card">
              <div className="mh-card-head">
                <ListChecks size={18} className="text-teal" />
                <h2>To do list</h2>
              </div>
              <div className="mh-todo-grid">
                <button
                  type="button"
                  className="mh-todo-tile"
                  onClick={() => openOrdersWithTab('pending')}
                >
                  <div className="todo-icon teal">
                    <ClipboardCheck size={19} />
                  </div>
                  <div className="todo-meta">
                    <span className="todo-label">Pending / Processing</span>
                    <strong className="todo-val">
                      {pendingOrders.length} <ChevronRight size={15} />
                    </strong>
                  </div>
                </button>

                <button
                  type="button"
                  className="mh-todo-tile"
                  onClick={() => openOrdersWithTab('shipped')}
                >
                  <div className="todo-icon purple">
                    <Box size={19} />
                  </div>
                  <div className="todo-meta">
                    <span className="todo-label">Shipped / Ready</span>
                    <strong className="todo-val">
                      {shippedOrders.length} <ChevronRight size={15} />
                    </strong>
                  </div>
                </button>

                <button
                  type="button"
                  className="mh-todo-tile"
                  onClick={() => openOrdersWithTab('in_transit')}
                >
                  <div className="todo-icon teal">
                    <MapPin size={19} />
                  </div>
                  <div className="todo-meta">
                    <span className="todo-label">Proceed Further (Transit)</span>
                    <strong className="todo-val">
                      {inTransitOrders.length} <ChevronRight size={15} />
                    </strong>
                  </div>
                </button>

                <button
                  type="button"
                  className="mh-todo-tile"
                  onClick={() => openOrdersWithTab('out_for_delivery')}
                >
                  <div className="todo-icon amber">
                    <Truck size={19} />
                  </div>
                  <div className="todo-meta">
                    <span className="todo-label">Out for Delivery (OTP)</span>
                    <strong className="todo-val">
                      {outOrders.length} <ChevronRight size={15} />
                    </strong>
                  </div>
                </button>
              </div>
            </section>

            {/* Daily Delivery Insights Chart Card */}
            <section className="mh-card">
              <div className="mh-card-head-split">
                <div className="mh-card-head">
                  <TrendingUp size={18} className="text-teal" />
                  <h2>Delivery Insights</h2>
                </div>
                <span className="mh-chart-tag">Daily Orders Overview</span>
              </div>

              {chartPoints.length === 0 ? (
                <div className="mh-chart-empty">
                  No delivery history recorded yet. Daily counts appear automatically as orders arrive.
                </div>
              ) : (
                <div className="mh-chart-box">
                  <div className="mh-chart-bars">
                    {chartPoints.map((pt) => {
                      const heightPct = Math.max(18, Math.round((pt.count / pt.maxVal) * 100));
                      return (
                        <div key={pt.dateKey} className="mh-chart-col">
                          <span className="chart-count">{pt.count}</span>
                          <div className="chart-bar-track">
                            <div
                              className="chart-bar-fill"
                              style={{ height: `${heightPct}%` }}
                              title={`${pt.label}: ${pt.count} orders`}
                            />
                          </div>
                          <span className="chart-date">{pt.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="mh-home-cta-row">
                <button
                  type="button"
                  className="mh-primary-cta"
                  onClick={() => openOrdersWithTab(activeOrdersCount > 0 ? 'all' : 'pending')}
                >
                  <Package size={16} />
                  <span>Open Date-Wise Orders Table</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* SECTION 2 & 3: ORDERS / OTP VERIFICATION */}
        {(activeNav === 'orders' || activeNav === 'otp') && (
          <div className="mh-content-stack">

            {/* Underline Status Tabs (only on Orders view) */}
            {activeNav === 'orders' && (
              <div className="mh-underline-tabs" role="tablist">
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'pending' ? 'active' : ''}`}
                  onClick={() => setOrderTab('pending')}
                >
                  Pending ({pendingOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'shipped' ? 'active' : ''}`}
                  onClick={() => setOrderTab('shipped')}
                >
                  Shipped ({shippedOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'in_transit' ? 'active' : ''}`}
                  onClick={() => setOrderTab('in_transit')}
                >
                  Proceed Further ({inTransitOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'out_for_delivery' ? 'active' : ''}`}
                  onClick={() => setOrderTab('out_for_delivery')}
                >
                  Out for Delivery ({outOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'delivered' ? 'active' : ''}`}
                  onClick={() => setOrderTab('delivered')}
                >
                  Delivered ({deliveredOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'exchange_return' ? 'active' : ''}`}
                  onClick={() => setOrderTab('exchange_return')}
                >
                  Exchange &amp; Return ({exchangeReturnOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'available' ? 'active' : ''}`}
                  onClick={() => setOrderTab('available')}
                >
                  Available Pickups ({availableOrders.length})
                </button>
                <button
                  type="button"
                  className={`mh-u-tab ${orderTab === 'all' ? 'active' : ''}`}
                  onClick={() => setOrderTab('all')}
                >
                  All ({orders.length})
                </button>
              </div>
            )}

            {/* Filter by Row (Meesho Style) */}
            <div className="mh-filter-row">
              <span className="mh-filter-label">Filter by:</span>

              <div className="mh-filter-chip">
                <Calendar size={14} className="text-teal" />
                <select
                  value={dateFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDateFilter(val);
                    if (val !== 'custom') setCustomDate('');
                  }}
                  aria-label="Filter by Order Date"
                >
                  <option value="all">Order Date: All</option>
                  <option value="today">Today</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="custom">Pick Date...</option>
                </select>
                {dateFilter === 'custom' && (
                  <input
                    type="date"
                    value={customDate}
                    onChange={(e) => setCustomDate(e.target.value)}
                    className="mh-date-input"
                  />
                )}
              </div>

              <div className="mh-filter-chip">
                <Banknote size={14} className="text-teal" />
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  aria-label="Filter by Payment Mode"
                >
                  <option value="all">Payment: All</option>
                  <option value="cod">COD Only</option>
                  <option value="paid">Prepaid / Paid</option>
                </select>
              </div>

              <div className="mh-search-box">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search ID, name, phone..."
                  aria-label="Search deliveries"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearchQuery('')}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {renderDateWiseOrdersTable(
              groupedOrders,
              activeNav === 'orders' && orderTab === 'available'
            )}
          </div>
        )}

        {/* SECTION 4: COD & PAYMENTS LEDGER */}
        {activeNav === 'payments' && (
          <div className="mh-content-stack">
            <div className="mh-todo-grid">
              <div className="mh-payment-kpi amber">
                <span className="pk-label">COD Cash Pending Collection</span>
                <strong className="pk-val">₹{pendingCodTotal.toFixed(0)}</strong>
                <span className="pk-sub">{pendingCodOrders.length} active COD order(s)</span>
              </div>
              <div className="mh-payment-kpi emerald">
                <span className="pk-label">COD Cash Collected (Delivered)</span>
                <strong className="pk-val">₹{collectedCodTotal.toFixed(0)}</strong>
                <span className="pk-sub">Verified at OTP handover</span>
              </div>
              <div className="mh-payment-kpi teal">
                <span className="pk-label">Online / Prepaid Orders</span>
                <strong className="pk-val">₹{prepaidTotal.toFixed(0)}</strong>
                <span className="pk-sub">No cash collection required</span>
              </div>
            </div>

            <div className="mh-table-card">
              <div className="mh-table-wrap">
                <table className="mh-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Mode</th>
                      <th>Amount</th>
                      <th>Collection Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                          No payment records found yet.
                        </td>
                      </tr>
                    ) : (
                      [...orders]
                        .sort(
                          (a, b) =>
                            new Date(b.placed_at || b.createdAt || 0) -
                            new Date(a.placed_at || a.createdAt || 0)
                        )
                        .map((o) => {
                          const isPendingCod =
                            o.payment_mode === 'COD' && o.payment_status !== 'paid';
                          return (
                            <tr key={o._id} className="mh-table-row">
                              <td className="td-order-id">{formatShortId(o._id)}</td>
                              <td>{formatCompactDateTime(o.placed_at || o.createdAt)}</td>
                              <td>
                                {o.delivery_address?.recipient_name ||
                                  `${o.user_id?.first_name || ''} ${o.user_id?.last_name || ''}`.trim() ||
                                  'Customer'}
                              </td>
                              <td>
                                <strong>{o.payment_mode || 'UPI'}</strong>
                              </td>
                              <td>
                                <strong>₹{Number(o.grand_total || 0).toFixed(0)}</strong>
                              </td>
                              <td>
                                <span className={`pay-pill ${isPendingCod ? 'cod' : 'paid'}`}>
                                  {isPendingCod ? 'Collect Cash on Delivery' : 'Paid / Collected ✓'}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Route Map Modal */}
      {selectedMapOrder && (
        <DeliveryRouteMapModal
          order={selectedMapOrder}
          onClose={() => setSelectedMapOrder(null)}
        />
      )}

      {/* Live Doorstep Camera Capture & Send Modal */}
      {cameraModal && (
        <div className="dvd-delivered-overlay" onClick={closeCameraProofModal}>
          <div className="er-cam-modal" onClick={(e) => e.stopPropagation()}>
            <div className="er-cam-modal-head">
              <div>
                <h3>{cameraModal.title}</h3>
                <p>
                  {formatShortId(cameraModal.order._id)} • {cameraModal.item?.medicine_name}
                </p>
              </div>
              <button type="button" className="er-modal-x" onClick={closeCameraProofModal}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmSendProof} className="er-cam-modal-body">
              <div className="er-cam-viewport">
                {capturedPreview ? (
                  <img src={capturedPreview} alt="Captured proof" className="er-cam-preview-img" />
                ) : cameraStreamActive ? (
                  <video ref={videoRef} autoPlay playsInline muted className="er-cam-video" />
                ) : (
                  <div className="er-cam-placeholder">
                    <Camera size={34} />
                    <p>{cameraError || 'Starting camera preview...'}</p>
                  </div>
                )}
              </div>

              <div className="er-cam-controls">
                {!capturedPreview ? (
                  <>
                    {cameraStreamActive && (
                      <button type="button" className="er-capture-btn" onClick={handleCaptureFromVideo}>
                        <Camera size={16} />
                        <span>Click Live Photo</span>
                      </button>
                    )}
                    <button type="button" className="er-upload-btn" onClick={() => fileInputRef.current?.click()}>
                      <Upload size={15} />
                      <span>Upload / Phone Camera</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="er-upload-btn"
                    onClick={() => {
                      setCapturedPreview('');
                      setCapturedFile(null);
                      startLiveCamera();
                    }}
                  >
                    <RotateCcw size={14} />
                    <span>Retake Photo</span>
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={handleFilePickForProof}
                />
              </div>

              <div className="er-send-target-box">
                <label className="er-send-label">Send Verification Photo To:</label>
                <div className="er-send-options">
                  <button type="button" className={`er-target-pill ${photoRecipient === 'pharmacist' ? 'active' : ''}`} onClick={() => setPhotoRecipient('pharmacist')}>
                    Pharmacist (Recommended)
                  </button>
                  <button type="button" className={`er-target-pill ${photoRecipient === 'both' ? 'active' : ''}`} onClick={() => setPhotoRecipient('both')}>
                    Pharmacist &amp; Delivery Team
                  </button>
                </div>
              </div>

              <div className="er-cam-footer">
                <button type="button" className="er-cancel-btn" onClick={closeCameraProofModal}>Cancel</button>
                <button type="submit" className="er-send-btn" disabled={!capturedPreview || Boolean(erBusyKey)}>
                  {erBusyKey ? <Loader2 size={15} className="spin" /> : <Send size={15} />}
                  <span>{erBusyKey ? 'Sending...' : 'Confirm & Send Photo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Zoomed Proof Photo Preview */}
      {proofZoomUrl && (
        <div className="dvd-delivered-overlay" onClick={() => setProofZoomUrl('')}>
          <div className="er-zoom-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="er-modal-x" onClick={() => setProofZoomUrl('')}>
              <X size={18} />
            </button>
            <img src={proofZoomUrl} alt="Exchange or Return verification" />
          </div>
        </div>
      )}

      {/* Post-OTP Product Delivered Confirmation Modal */}
      {deliveredModalOrder && (
        <div
          className="dvd-delivered-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delivered-modal-title"
          onClick={() => setDeliveredModalOrder(null)}
        >
          <div className="dvd-delivered-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="dvd-delivered-x"
              onClick={() => setDeliveredModalOrder(null)}
              aria-label="Close delivery confirmation"
            >
              <X size={18} />
            </button>

            <div className="dvd-delivered-badge">
              <CheckCircle2 size={38} />
            </div>

            <h2 id="delivered-modal-title">Product Delivered</h2>
            <p className="dvd-delivered-sub">
              Customer OTP verified successfully and handover is complete.
            </p>

            <div className="dvd-delivered-summary">
              <div className="delivered-sum-row">
                <span>Order ID</span>
                <strong>{formatShortId(deliveredModalOrder._id)}</strong>
              </div>
              <div className="delivered-sum-row">
                <span>Customer</span>
                <strong>
                  {deliveredModalOrder.delivery_address?.recipient_name?.trim() ||
                    `${deliveredModalOrder.user_id?.first_name || ''} ${deliveredModalOrder.user_id?.last_name || ''}`.trim() ||
                    'Customer'}
                </strong>
              </div>
              <div className="delivered-sum-row">
                <span>Products</span>
                <strong>
                  {deliveredModalOrder.total_items || deliveredModalOrder.items?.length || 1}{' '}
                  {(deliveredModalOrder.total_items || deliveredModalOrder.items?.length || 1) === 1
                    ? 'item'
                    : 'items'}{' '}
                  (₹{Number(deliveredModalOrder.grand_total || 0).toFixed(0)})
                </strong>
              </div>
              <div className="delivered-sum-row highlight-dt">
                <span>Delivered Date &amp; Time</span>
                <strong>
                  {formatDateTime(deliveredModalOrder.tracking?.delivered_at || new Date())}
                </strong>
              </div>
            </div>

            <button
              type="button"
              className="dvd-delivered-close-btn"
              onClick={() => setDeliveredModalOrder(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryDashboard;
