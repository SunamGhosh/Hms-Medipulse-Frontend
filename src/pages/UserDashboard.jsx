import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Activity, CalendarCheck, Stethoscope, Pill, User, LogOut,
  ArrowRight, Clock, Heart, ShieldCheck, ArrowUpRight, Users,
  X, CheckCircle2, AlertCircle, XCircle, Loader2, Plus, Video, Package, Truck, Trash2, CreditCard,
  ChevronLeft, ChevronRight, FileText, Download, Banknote, Check, MapPin, Headphones, RotateCcw, Eye, CalendarDays, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  APPOINTMENT_STATUS_TABS,
  APPOINTMENT_DATE_TABS,
  getEffectiveAppointmentStatus,
  matchesAppointmentStatus,
  matchesAppointmentDate,
  getStatusCounts,
  getDateCounts,
} from '../utils/appointmentFilters';
import './UserDashboard.css';
import './MyOrders.css';
import './PharmacyPage.css';
import BookAppointmentModal from '../components/BookAppointmentModal';
import DoctorLocationMapModal from '../components/DoctorLocationMapModal';
import UserSidebar from '../components/UserSidebar';
import OrderListCard from '../components/OrderListCard';
import OrderDetailsView from '../components/OrderDetailsView';
import WelcomeCouponBanner, { CheckoutCouponCard } from '../components/WelcomeCouponCard';
import AddressBookSection from '../components/AddressBookSection';
import ProfileDropdown from '../components/ProfileDropdown';
import { confirmAction } from '../components/ConfirmModal';

import API_BASE_URL from '../config/api';

const API = API_BASE_URL;
const getToken = () => localStorage.getItem('userToken');

/* ── status colour map ── */
const STATUS_CONFIG = {
  pending: { color: 'blue', label: 'Pending', dot: '#3b82f6' },
  confirmed: { color: 'teal', label: 'Confirmed', dot: '#0d9488' },
  completed: { color: 'green', label: 'Completed', dot: '#10b981' },
  expired: { color: 'amber', label: 'Expired', dot: '#d97706' },
  cancelled: { color: 'rose', label: 'Cancelled', dot: '#f43f5e' },
  rejected: { color: 'orange', label: 'Rejected', dot: '#f97316' },
};

/* ── order status colour map ── */
const ORDER_STATUS_CONFIG = {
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

/* ── views ── */
const VIEWS = {
  DASHBOARD: 'dashboard',
  APPOINTMENTS: 'appointments',
  RECORDS: 'records',
  PROFILE: 'profile',
  ORDERS: 'orders',
};

const UserDashboard = () => {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth <= 1024);
  const [userName, setUserName] = useState('');
  const [greeting, setGreeting] = useState('');
  const [view, setView] = useState(VIEWS.DASHBOARD);
  const location = useLocation();

  useEffect(() => {
    if (location.state?.view && Object.values(VIEWS).includes(location.state.view)) {
      setView(location.state.view);
    }
  }, [location.state]);
  const [isBookModalOpen, setIsBookModalOpen] = useState(false);
  const [selectedOrderTarget, setSelectedOrderTarget] = useState(null);
  const [trackingModalItem, setTrackingModalItem] = useState(null);
  const [isTrackingModalOpen, setIsTrackingModalOpen] = useState(false);

  useEffect(() => {
    if (view !== VIEWS.ORDERS) {
      setSelectedOrderTarget(null);
    }
  }, [view]);

  const handleTrackItem = (flatItem) => {
    setTrackingModalItem(flatItem);
    setIsTrackingModalOpen(true);
  };

  /* ── Live Ticker for Scheduled Meet Time ── */
  const [nowTime, setNowTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNowTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /* ── API data ── */
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [orders, setOrders] = useState([]);
  const [apptLoading, setApptLoading] = useState(false);
  const [patientLoading, setPatientLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [showProfilePicModal, setShowProfilePicModal] = useState(false);
  const photoInputRef = React.useRef(null);

  /* ── Prescription Modal State ── */
  const [patientPrescriptions, setPatientPrescriptions] = useState([]);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [prescriptionLoading, setPrescriptionLoading] = useState(false);

  /* ── Fee Payment Modal State ── */
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentAppt, setPaymentAppt] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [couponEligibility, setCouponEligibility] = useState(null);
  const [applyApptCoupon, setApplyApptCoupon] = useState(false);
  const [referralInfo, setReferralInfo] = useState(null);
  const prevReferralCountRef = React.useRef(null);

  /* ── Follow-up Request Modal State ── */
  const [userApptFilter, setUserApptFilter] = useState('all');
  const [userDateFilter, setUserDateFilter] = useState('');
  const [userDatePreset, setUserDatePreset] = useState('');
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpAppt, setFollowUpAppt] = useState(null);
  const [followUpForm, setFollowUpForm] = useState({
    follow_up_date: '',
    follow_up_time: '10:00',
    follow_up_reason: ''
  });
  const [submittingFollowUp, setSubmittingFollowUp] = useState(false);
  const [followUpBookedSlots, setFollowUpBookedSlots] = useState([]);
  const [loadingFollowUpSlots, setLoadingFollowUpSlots] = useState(false);

  const SLOT_TIMES = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
    '15:00', '15:30', '16:00', '16:30', '17:00'
  ];

  const isSlotPassed = (dateStr, timeStr) => {
    if (!dateStr || !timeStr) return false;
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const todayStr = `${year}-${month}-${day}`;

    if (dateStr < todayStr) return true;
    if (dateStr > todayStr) return false;

    const [slotH, slotM] = timeStr.split(':').map(Number);
    const currentH = now.getHours();
    const currentM = now.getMinutes();

    if (slotH < currentH) return true;
    if (slotH === currentH && slotM <= currentM) return true;
    return false;
  };

  const isSlotBooked = (slotTime, list) => {
    if (!list || !list.length || !slotTime) return false;
    if (list.includes(slotTime)) return true;
    const clean = String(slotTime).trim().toLowerCase();
    return list.some(b => String(b).trim().toLowerCase() === clean);
  };

  const openFollowUpModal = (appt) => {
    setFollowUpAppt(appt);
    const todayStr = new Date().toISOString().split('T')[0];
    const presDateStr = appt.appointment_date ? new Date(appt.appointment_date).toISOString().split('T')[0] : '';
    const minDateStr = (presDateStr && presDateStr > todayStr) ? presDateStr : todayStr;
    const assignedRawDate = appt.assigned_follow_up_date || appt.follow_up_date;
    const docFollowUpDateStr = assignedRawDate ? new Date(assignedRawDate).toISOString().split('T')[0] : '';
    const defaultDate = (docFollowUpDateStr && docFollowUpDateStr >= minDateStr) ? docFollowUpDateStr : minDateStr;

    let defaultTime = '10:00';
    if (defaultDate === todayStr) {
      const upcoming = SLOT_TIMES.find(t => !isSlotPassed(defaultDate, t));
      defaultTime = upcoming || (SLOT_TIMES[SLOT_TIMES.length - 1] || '17:00');
    } else {
      defaultTime = (appt.assigned_follow_up_time && !isSlotPassed(defaultDate, appt.assigned_follow_up_time))
        ? appt.assigned_follow_up_time
        : '10:00';
    }

    setFollowUpForm({
      follow_up_date: defaultDate,
      follow_up_time: defaultTime,
      follow_up_reason: ''
    });
    setShowFollowUpModal(true);
  };

  useEffect(() => {
    if (!followUpAppt || !followUpForm.follow_up_date) {
      setFollowUpBookedSlots([]);
      return;
    }
    const docId = typeof followUpAppt.doctor_id === 'object' ? followUpAppt.doctor_id?._id : followUpAppt.doctor_id;
    if (!docId) return;

    const fetchSlots = async () => {
      setLoadingFollowUpSlots(true);
      try {
        const res = await fetch(`${API}/appointment/slots/${docId}/${followUpForm.follow_up_date}`);
        const data = await res.json();
        if (res.ok) {
          setFollowUpBookedSlots(data.bookedTimes || data.booked_slots || data.slots || []);
        } else {
          setFollowUpBookedSlots([]);
        }
      } catch {
        setFollowUpBookedSlots([]);
      } finally {
        setLoadingFollowUpSlots(false);
      }
    };
    fetchSlots();
  }, [followUpAppt, followUpForm.follow_up_date]);

  const handleConfirmFollowUpRequest = async (e) => {
    e.preventDefault();
    if (!followUpAppt || !followUpForm.follow_up_date) {
      toast.error('Please select a valid follow-up date');
      return;
    }
    if (!followUpForm.follow_up_reason || !followUpForm.follow_up_reason.trim()) {
      toast.error('Please enter a reason for the follow-up request.');
      return;
    }
    if (isSlotPassed(followUpForm.follow_up_date, followUpForm.follow_up_time)) {
      toast.error('Selected time slot has already passed. Please choose an upcoming time slot.');
      return;
    }
    const token = getToken();
    if (!token) return;
    setSubmittingFollowUp(true);
    try {
      const res = await fetch(`${API}/appointment/${followUpAppt._id}/request-followup`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(followUpForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Free follow-up request submitted to doctor!');
        setShowFollowUpModal(false);
        setFollowUpAppt(null);
        fetchAppointments();
      } else {
        toast.error(data.message || 'Failed to submit follow-up request');
      }
    } catch (err) {
      toast.error(err.message || 'Server error submitting follow-up request');
    } finally {
      setSubmittingFollowUp(false);
    }
  };

  /* ── Doctor Clinic Location Map Modal State ── */
  const [showDoctorMapModal, setShowDoctorMapModal] = useState(false);
  const [selectedApptForMap, setSelectedApptForMap] = useState(null);

  /* ── Parse appointment scheduled Date object ── */
  const getScheduledDateTime = useCallback((appt) => {
    if (!appt?.appointment_date || !appt?.appointment_time) return null;
    const d = new Date(appt.appointment_date);
    const timeStr = String(appt.appointment_time).trim();
    let hours = 0;
    let minutes = 0;
    if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) {
      const isPm = timeStr.toLowerCase().includes('pm');
      const cleanTime = timeStr.replace(/(am|pm)/gi, '').trim();
      const parts = cleanTime.split(':').map(Number);
      hours = parts[0] || 0;
      minutes = parts[1] || 0;
      if (isPm && hours < 12) hours += 12;
      if (!isPm && hours === 12) hours = 0;
    } else {
      const parts = timeStr.split(':').map(Number);
      hours = parts[0] || 0;
      minutes = parts[1] || 0;
    }
    d.setHours(hours, minutes, 0, 0);
    return d;
  }, []);

  const isBeforeScheduledTime = useCallback((appt) => {
    const scheduled = getScheduledDateTime(appt);
    if (!scheduled) return false;
    return nowTime < scheduled;
  }, [getScheduledDateTime, nowTime]);

  const getFollowUpScheduledDateTime = useCallback((appt) => {
    if (!appt?.follow_up_date) return null;
    const d = new Date(appt.follow_up_date);
    const timeStr = String(appt.follow_up_time || appt.appointment_time || '10:00').trim();
    let hours = 0;
    let minutes = 0;
    if (timeStr.toLowerCase().includes('am') || timeStr.toLowerCase().includes('pm')) {
      const isPm = timeStr.toLowerCase().includes('pm');
      const cleanTime = timeStr.replace(/(am|pm)/gi, '').trim();
      const parts = cleanTime.split(':').map(Number);
      hours = parts[0] || 0;
      minutes = parts[1] || 0;
      if (isPm && hours < 12) hours += 12;
      if (!isPm && hours === 12) hours = 0;
    } else {
      const parts = timeStr.split(':').map(Number);
      hours = parts[0] || 0;
      minutes = parts[1] || 0;
    }
    let year, month, date;
    if (typeof appt.follow_up_date === 'string' && appt.follow_up_date.includes('-')) {
      const dateParts = appt.follow_up_date.split('T')[0].split('-').map(Number);
      year = dateParts[0];
      month = dateParts[1] - 1;
      date = dateParts[2];
    } else {
      year = d.getFullYear();
      month = d.getMonth();
      date = d.getDate();
    }
    return new Date(year, month, date, hours, minutes, 0, 0);
  }, []);

  const isFollowUpMeetTimeReached = useCallback((appt) => {
    const scheduled = getFollowUpScheduledDateTime(appt);
    if (!scheduled) return true;
    return nowTime >= scheduled;
  }, [getFollowUpScheduledDateTime, nowTime]);

  const getEffectiveFollowUpStatus = useCallback((appt) => {
    const st = (appt?.follow_up_status || 'none').toLowerCase().trim();
    if (['completed', 'cancelled', 'rejected', 'expired'].includes(st)) return st;

    const scheduled = getFollowUpScheduledDateTime(appt);
    if (scheduled) {
      if (st === 'requested' && nowTime > scheduled) {
        return 'expired';
      }
      if (st === 'accepted') {
        const windowEnd = new Date(scheduled.getTime() + 30 * 60 * 1000);
        if (nowTime > windowEnd) return 'expired';
      }
    }
    return st;
  }, [getFollowUpScheduledDateTime, nowTime]);

  const getEffectiveFollowUpExpireReason = useCallback((appt) => {
    if (appt?.follow_up_expire_reason) return appt.follow_up_expire_reason;
    const st = (appt?.follow_up_status || 'none').toLowerCase().trim();
    const scheduled = getFollowUpScheduledDateTime(appt);

    if (scheduled) {
      if (st === 'requested' && nowTime > scheduled) {
        return "Follow-up meet expired without doctor confirmation";
      }
      if (st === 'accepted') {
        const windowEnd = new Date(scheduled.getTime() + 30 * 60 * 1000);
        if (nowTime > windowEnd) {
          if (appt?.consult_mode === 'online') {
            const docJoined = Boolean(appt.follow_up_doctor_joined || appt.follow_up_meet_time_start);
            const patJoined = Boolean(appt.follow_up_patient_joined);
            if (docJoined && !patJoined) {
              return "Follow-up meet expired because of patient unavailability";
            }
            return "Follow-up meet expired because of doctor unavailability";
          } else {
            if (appt?.follow_up_patient_arrived) {
              return "Follow-up meet expired because of doctor unavailability";
            }
            return "Follow-up meet expired because of patient unavailability";
          }
        }
      }
    }
    return "";
  }, [getFollowUpScheduledDateTime, nowTime]);

  const getDoctorAssignedFollowUpDateTime = useCallback((appt) => {
    if (!appt) return null;
    const rawDate = appt.assigned_follow_up_date || appt.follow_up_date;
    if (!rawDate) return null;

    const d = new Date(rawDate);
    if (isNaN(d.getTime())) return null;

    // Follow-up meet scheduling option lasts till the last meet time of the assigned date
    let hours = 17;
    let minutes = 0;

    const docEnd = appt.doctor_id && typeof appt.doctor_id === 'object' ? appt.doctor_id.work_time_end : null;
    const timeSource = docEnd || (appt.assigned_follow_up_time !== appt.appointment_time ? appt.assigned_follow_up_time : null);

    if (timeSource) {
      const clean = String(timeSource).trim();
      if (clean.toLowerCase().includes('am') || clean.toLowerCase().includes('pm')) {
        const isPm = clean.toLowerCase().includes('pm');
        const numPart = clean.replace(/(am|pm)/gi, '').trim();
        const parts = numPart.split(':').map(Number);
        let h = parts[0] || 0;
        const m = parts[1] || 0;
        if (isPm && h < 12) h += 12;
        if (!isPm && h === 12) h = 0;
        if (h > 17 || (h === 17 && m > 0)) {
          hours = h;
          minutes = m;
        }
      } else if (clean.includes(':')) {
        const parts = clean.split(':').map(Number);
        const h = parts[0] || 0;
        const m = parts[1] || 0;
        if (h > 17 || (h === 17 && m > 0)) {
          hours = h;
          minutes = m;
        }
      }
    }

    let year, month, date;
    if (typeof rawDate === 'string' && rawDate.includes('-')) {
      const dateParts = rawDate.split('T')[0].split('-').map(Number);
      year = dateParts[0];
      month = dateParts[1] - 1;
      date = dateParts[2];
    } else {
      year = d.getFullYear();
      month = d.getMonth();
      date = d.getDate();
    }

    return new Date(year, month, date, hours, minutes, 0, 0);
  }, []);

  const isDoctorAssignedFollowUpPassed = useCallback((appt) => {
    const deadline = getDoctorAssignedFollowUpDateTime(appt);
    if (!deadline) return false;
    return nowTime > deadline;
  }, [getDoctorAssignedFollowUpDateTime, nowTime]);

  const openDoctorMapModal = (appt) => {
    setSelectedApptForMap(appt);
    setShowDoctorMapModal(true);
  };

  const fetchMyPatientPrescriptions = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/prescription/patient/my-prescriptions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setPatientPrescriptions(data.prescriptions || []);
    } catch { /* silent */ }
  }, []);

  const handleViewPrescription = async (target) => {
    setShowPrescriptionModal(true);
    setPrescriptionLoading(true);
    setSelectedPrescription(null);
    try {
      const isFollowUp = target?.prescription_type === 'follow_up' || target?.type === 'follow_up';
      const apptId = typeof target === 'object' ? (target?.appointment_id?._id || target?.appointment_id || (String(target?._id || '').startsWith('APPOINTMENT') ? target?._id : null)) : (String(target || '').startsWith('APPOINTMENT') ? target : null);
      const directPrescId = typeof target === 'object' ? (!String(target?._id || '').startsWith('APPOINTMENT') ? target?._id : null) : (!String(target || '').startsWith('APPOINTMENT') ? target : null);

      let fetchedPrescription = null;

      // 1. Direct prescription ID fetch
      if (directPrescId) {
        const resDirect = await fetch(`${API}/prescription/${directPrescId}`, {
          headers: { Authorization: `Bearer ${getToken()}` }
        });
        if (resDirect.ok) {
          const dDirect = await resDirect.json();
          if (dDirect.prescription) fetchedPrescription = dDirect.prescription;
        }
      }

      // 2. Fetch by appointment ID (with ?type=follow_up if follow-up)
      if (!fetchedPrescription && apptId) {
        const url = isFollowUp
          ? `${API}/prescription/appointment/${apptId}?type=follow_up`
          : `${API}/prescription/appointment/${apptId}`;
        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${getToken()}` }
        });
        const data = await res.json();
        if (res.ok && data.prescription) {
          fetchedPrescription = data.prescription;
        }
      }

      // 3. Fallback to local patientPrescriptions
      if (!fetchedPrescription && apptId) {
        const found = patientPrescriptions.find(p => 
          ((p.appointment_id?._id || p.appointment_id) === apptId || p._id === apptId) &&
          (isFollowUp ? p.prescription_type === 'follow_up' : p.prescription_type !== 'follow_up')
        );
        if (found) {
          fetchedPrescription = found;
        } else if (typeof target === 'object') {
          fetchedPrescription = target;
        }
      }

      if (fetchedPrescription) {
        if (fetchedPrescription.follow_up_date === undefined && fetchedPrescription.medical_record_id?.follow_up_date) {
          fetchedPrescription.follow_up_date = fetchedPrescription.medical_record_id.follow_up_date;
        }
        setSelectedPrescription(fetchedPrescription);
      } else {
        toast.info('Prescription record has not been added by your doctor yet.');
        setShowPrescriptionModal(false);
      }
    } catch {
      toast.error('Failed to load prescription record.');
      setShowPrescriptionModal(false);
    } finally {
      setPrescriptionLoading(false);
    }
  };

  /* ── auth ── */
  useEffect(() => {
    const token = getToken();
    if (!token) { navigate('/login'); return; }
    const stored = localStorage.getItem('userName') || 'User';
    setUserName(stored.charAt(0).toUpperCase() + stored.slice(1));
    const h = new Date().getHours();
    if (h < 12) setGreeting('Good morning');
    else if (h < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, [navigate]);

  /* ── fetch appointments ── */
  const fetchAppointments = useCallback(async (isPolling = false) => {
    const token = getToken();
    if (!token) return;
    if (!isPolling) setApptLoading(true);
    try {
      const res = await fetch(`${API}/appointment/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        const sorted = (data.appointments || []).sort(
          (a, b) => new Date(b.appointment_date) - new Date(a.appointment_date)
        );
        setAppointments(sorted);
      }
    } catch { /* silent */ }
    finally { if (!isPolling) setApptLoading(false); }
  }, []);

  /* ── fetch patients ── */
  const fetchPatients = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setPatientLoading(true);
    try {
      const res = await fetch(`${API}/patient/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setPatients(data.patients || []);
    } catch { /* silent */ }
    finally { setPatientLoading(false); }
  }, []);

  /* ── fetch profile ── */
  const fetchProfile = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/user/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUserProfile(data.user);
        localStorage.setItem('userProfileImg', data.user?.profile_img || '');
        window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.user }));
      }
    } catch { /* silent */ }
  }, []);

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please select an image file'); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error('Image must be less than 5MB'); return; }

    setPhotoUploading(true);
    const token = getToken();
    const formData = new FormData();
    formData.append('profile_img', file);

    try {
      const res = await fetch(`${API}/user/update`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Profile picture updated successfully!');
        if (data.updatedUser) {
          setUserProfile(data.updatedUser);
          localStorage.setItem('userProfileImg', data.updatedUser.profile_img || '');
          window.dispatchEvent(new CustomEvent('user-profile-updated', { detail: data.updatedUser }));
        } else {
          fetchProfile();
        }
      } else {
        toast.error(data.message || 'Failed to upload picture');
      }
    } catch {
      toast.error('Error updating profile picture');
    } finally {
      setPhotoUploading(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const fetchOrders = useCallback(async (silent = false) => {
    const token = getToken();
    if (!token) return;
    if (!silent) setOrdersLoading(true);
    try {
      const res = await fetch(`${API}/api/payment/my-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setOrders(data.orders || []);
    } catch { /* silent */ }
    finally {
      if (!silent) setOrdersLoading(false);
    }
  }, []);

  /* ── remove order ── */
  const handleRemoveOrder = async (orderId) => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/payment/my-orders/${orderId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Order removed successfully');
        setOrders(prev => prev.filter(o => o._id !== orderId));
      } else {
        toast.error(data.message || 'Failed to remove order');
      }
    } catch (error) {
      toast.error('Error removing order');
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
    const token = getToken();
    try {
      const res = await fetch(`${API}/api/payment/update-order-status/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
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
      toast.error('Error cancelling order');
    }
  };

  const handleNeedHelp = (order, item) => {
    window.dispatchEvent(new CustomEvent('open-chatbot-help', {
      detail: { order, item }
    }));
  };

  useEffect(() => {
    const handleOrderStatusUpdated = (e) => {
      const { orderId, status } = e.detail;
      setOrders(prev => prev.map(o => o._id === orderId ? { ...o, status } : o));
    };
    window.addEventListener('order-status-updated', handleOrderStatusUpdated);
    return () => window.removeEventListener('order-status-updated', handleOrderStatusUpdated);
  }, []);

  const fetchCouponEligibility = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/api/payment/coupon-eligibility`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) setCouponEligibility(data);
    } catch { /* silent */ }
  }, []);

  const fetchReferralInfo = useCallback(async (isPolling = false) => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API}/user/referral`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const nextCount = Number(data.referralCount || 0);
        if (isPolling && prevReferralCountRef.current !== null && nextCount > prevReferralCountRef.current) {
          const latestName = data.referredUsers?.[0]?.name || 'A friend';
          toast.success(`🎉 ${latestName} created an account using your referral!`);
        }
        prevReferralCountRef.current = nextCount;
        setReferralInfo(data);
      }
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchAppointments();
    fetchPatients();
    fetchProfile();
    fetchOrders();
    fetchMyPatientPrescriptions();
    fetchCouponEligibility();
    fetchReferralInfo();

    const pollInterval = setInterval(() => {
      fetchAppointments(true);
      fetchOrders(true);
      fetchReferralInfo(true);
    }, 5000);

    const handleResize = () => {
      if (window.innerWidth <= 1024) {
        setSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => {
      clearInterval(pollInterval);
      window.removeEventListener('resize', handleResize);
    };
  }, [fetchAppointments, fetchPatients, fetchProfile, fetchOrders, fetchMyPatientPrescriptions, fetchCouponEligibility, fetchReferralInfo]);

  /* refresh after booking */
  const handleBookClose = () => {
    setIsBookModalOpen(false);
    fetchAppointments();
    fetchCouponEligibility();
  };

  /* ── cancel appointment ── */
  const handleCancel = async (id) => {
    const confirmed = await confirmAction({
      title: 'Cancel Appointment',
      message: 'Are you sure you want to cancel this appointment?',
      confirmText: 'Yes, Cancel',
      cancelText: 'Keep',
    });
    if (!confirmed) return;
    const token = getToken();
    try {
      const res = await fetch(`${API}/appointment/${id}/cancel`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ cancel_reason: 'Cancelled by user' })
      });
      if (res.ok) {
        toast.success('Appointment cancelled successfully');
        fetchAppointments();
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to cancel appointment');
      }
    } catch {
      toast.error('An error occurred while cancelling');
    }
  };

  /* ── join video call & send reminder email ── */
  const handleJoinVideoCall = async (apptOrId) => {
    const apptId = typeof apptOrId === 'object' ? apptOrId._id : apptOrId;
    const token = getToken();

    try {
      const res = await fetch(`${API}/appointment/${apptId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      const currentAppt = data?.appointment || data;

      if (currentAppt && (currentAppt.status === 'completed' || currentAppt.meet_time_end)) {
        toast.error("Consultation has ended now and status is marked as Completed.");
        fetchAppointments();
        return;
      }
    } catch (e) {
      console.warn('Error checking appointment status before join:', e);
    }

    fetch(`${API}/appointment/${apptId}/video-call-reminder`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      }
    }).catch(err => console.error('Video call reminder failed:', err));

    toast.success("Meeting is live! Rejoining video call room...");
    navigate(`/video-call/MediPulse_${apptId}?role=patient`, { state: { role: 'patient' } });
  };

  /* ── join follow-up video call ── */
  const handleJoinFollowUpVideoCall = async (apptOrId) => {
    const apptId = typeof apptOrId === 'object' ? apptOrId._id : apptOrId;
    const token = getToken();

    try {
      const res = await fetch(`${API}/appointment/${apptId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      const currentAppt = data?.appointment || data;

      const effStatus = getEffectiveFollowUpStatus(currentAppt);
      if (effStatus === 'completed') {
        toast.error("Follow-up consultation has ended and is marked as Completed.");
        fetchAppointments();
        return;
      }
      if (effStatus === 'expired') {
        const reason = getEffectiveFollowUpExpireReason(currentAppt);
        toast.error(reason || "Follow-up meet has expired.");
        fetchAppointments();
        return;
      }
    } catch (e) {
      console.warn('Error checking follow-up appointment status before join:', e);
    }

    // Call backend endpoint to mark patient as joined
    try {
      await fetch(`${API}/appointment/${apptId}/followup-join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
    } catch (err) {
      console.warn('Failed to record follow-up patient join:', err);
    }

    toast.success("Joining follow-up video consultation room...");
    navigate(`/video-call/MediPulse_${apptId}_followup?role=patient`, { state: { role: 'patient' } });
  };

  /* ── mark arrived at clinic for offline follow-up ── */
  const handleMarkFollowUpArrived = async (apptOrId) => {
    const apptId = typeof apptOrId === 'object' ? apptOrId._id : apptOrId;
    const token = getToken();
    try {
      const res = await fetch(`${API}/appointment/${apptId}/followup-arrive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(data.message || 'Marked as arrived at doctor\'s clinic for follow-up!');
        fetchAppointments();
      } else {
        toast.error(data.message || 'Failed to record arrival status');
      }
    } catch (err) {
      toast.error('Network error updating arrival status');
    }
  };

  /* ── pay for confirmed appointment modal handler ── */
  const openPaymentModal = (appt) => {
    setPaymentAppt(appt);
    setShowPaymentModal(true);
  };

  const handleConfirmPayment = async () => {
    if (!paymentAppt) return;
    const token = getToken();
    if (!token) {
      toast.error('Session expired. Please log in again.');
      return;
    }
    setProcessingPayment(true);
    const canApplyCoupon = !paymentAppt.coupon_code && Boolean(couponEligibility?.firstAppointmentEligible) && applyApptCoupon;
    const baseFee = Number(paymentAppt.consultation_fee || 0);
    const payableFee = canApplyCoupon
      ? Math.max(0, Number((baseFee - Math.round(baseFee * 0.10 * 100) / 100).toFixed(2)))
      : baseFee;

    // Online Digital Payment via Razorpay
    try {
      const res = await fetch(`${API}/api/payment/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amount: payableFee,
          appointment_id: paymentAppt._id,
          apply_coupon: canApplyCoupon,
          coupon_code: canApplyCoupon ? 'WELCOME10' : ''
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.message || 'Failed to initiate digital payment order');
        setProcessingPayment(false);
        return;
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: data.order.amount,
        currency: data.order.currency || 'INR',
        name: 'MediPulse Healthcare',
        description: `Consultation Fee with Dr. ${paymentAppt.doctor_id?.first_name || ''} ${paymentAppt.doctor_id?.last_name || ''}`,
        order_id: data.order.id,
        handler: async (response) => {
          try {
            const verifyRes = await fetch(`${API}/api/payment/verify-appointment-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                appointment_id: paymentAppt._id,
                apply_coupon: canApplyCoupon,
                coupon_code: canApplyCoupon ? 'WELCOME10' : ''
              })
            });
            const verifyData = await verifyRes.json();
            if (verifyRes.ok && verifyData.success) {
              toast.success('Payment verified successfully! Appointment confirmed.');
              setShowPaymentModal(false);
              setPaymentAppt(null);
              setApplyApptCoupon(false);
              fetchAppointments();
              fetchCouponEligibility();
            } else {
              toast.error(verifyData.message || 'Payment verification failed');
            }
          } catch (err) {
            toast.error('Error verifying payment: ' + err.message);
          } finally {
            setProcessingPayment(false);
          }
        },
        modal: {
          ondismiss: () => {
            setProcessingPayment(false);
          }
        },
        prefill: {
          name: userName,
          email: userProfile?.email || ''
        },
        theme: { color: '#0d9488' }
      };

      if (!window.Razorpay) {
        toast.error('Razorpay SDK not available. Check your internet connection.');
        setProcessingPayment(false);
        return;
      }
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error('Error initiating digital payment');
      setProcessingPayment(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    toast.success('Logged out successfully');
    navigate('/login');
  };

  /* ── derived stats ── */
  const totalAppts = appointments.length;
  const pendingAppts = appointments.filter(a => a.status === 'pending').length;
  const completedAppts = appointments.filter(a => a.status === 'completed').length;
  const activePatients = patients.filter(p => p.status === 'active').length;

  const stats = [
    { icon: <CalendarCheck size={22} />, label: 'Total Appointments', value: apptLoading ? '…' : totalAppts, trend: `${pendingAppts} pending`, color: 'teal' },
    { icon: <Users size={22} />, label: 'Family Members', value: patientLoading ? '…' : activePatients, trend: 'Patients', color: 'blue' },
    { icon: <CheckCircle2 size={22} />, label: 'Completed', value: apptLoading ? '…' : completedAppts, trend: 'Visits done', color: 'purple' },
    { icon: <Heart size={22} />, label: 'Health Score', value: '92%', trend: '+5%', color: 'rose' },
  ];

  const quickActions = [
    { icon: <CalendarCheck size={20} />, label: 'Book Appointment', desc: 'Schedule with a doctor', action: () => setIsBookModalOpen(true), color: 'teal' },
    { icon: <Stethoscope size={20} />, label: 'Find Doctors', desc: 'Browse specialists', to: '/doctors', color: 'blue' },
    { icon: <Pill size={20} />, label: 'Order Medicine', desc: 'From our pharmacy', to: '/pharmacy', color: 'purple' },
    { icon: <ShieldCheck size={20} />, label: 'Health Records', desc: 'View your history', action: () => setView(VIEWS.APPOINTMENTS), color: 'green' },
  ];

  /* ── helpers ── */
  const formatDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

  const handleDownloadRecord = (rec) => {
    if (!rec) return;
    const pName = rec.patient_id?.first_name
      ? `${rec.patient_id.first_name} ${rec.patient_id.last_name || ''}`.trim()
      : (userProfile ? `${userProfile.first_name} ${userProfile.last_name || ''}`.trim() : 'Patient');
    const docName = rec.doctor_id?.first_name 
      ? `Dr. ${rec.doctor_id.first_name} ${rec.doctor_id.last_name || ''}`
      : 'Dr. Attending Doctor';
    const docSpec = rec.doctor_id?.specialization || 'Specialist Doctor';
    const docEmail = rec.doctor_id?.email || '';
    const docPhone = rec.doctor_id?.phone || '+91 98765 12345';
    const docAddress = rec.doctor_id?.visit_address || 'Medipulse OPD Block, Sector 4';
    const recDate = formatDate(rec.prescribed_date || rec.createdAt);
    const disease = rec.disease || rec.diagnosis || rec.appointment_id?.disease || 'General Consultation';
    const age = rec.patient_age || rec.age || (rec.patient_id?.dob ? Math.floor((new Date() - new Date(rec.patient_id.dob)) / (365.25 * 24 * 60 * 60 * 1000)) : '') || rec.patient_id?.age || userProfile?.age || 'N/A';
    const gender = rec.patient_id?.gender || userProfile?.gender || 'Male';
    const phone = rec.patient_id?.phone || userProfile?.phone || '+91 98765 43210';
    const followUpDateStr = rec.follow_up_date ? formatDate(rec.follow_up_date) : null;
    const docSig = rec.doctor_id?.signature;

    let medsText = '';
    if (Array.isArray(rec.medicines) && rec.medicines.length > 0) {
      medsText = rec.medicines.map((m, i) => 
        `${i + 1}. ${m.medicine_name || m.name} | Dosage: ${m.dosage || '1 Tablet'} | Freq: ${m.frequency || 'Once a day'} | Duration: ${m.duration || '5 Days'} | Qty: ${m.quantity || 1} | Inst: ${m.instructions || 'After food'}`
      ).join('\n');
    } else {
      medsText = 'No prescribed medicines attached.';
    }

    const content = `
====================================================================
           MEDIPULSE MULTISPECIALTY CLINIC & CARE CENTER
                  OFFICIAL MEDICAL RECORD & PRESCRIPTION
====================================================================

DOCTOR DETAILS:
--------------------------------------------------------------------
Doctor Name  : ${docName} (${docSpec})
Email        : ${docEmail}
Phone        : ${docPhone}
Clinic Addr  : ${docAddress}

PATIENT & CONSULTATION DETAILS:
--------------------------------------------------------------------
Patient Name : ${pName}
Age / Gender : ${age} Yrs / ${gender}
Date         : ${recDate}
Phone        : ${phone}
Disease      : ${disease}
${followUpDateStr ? `Follow-up Date: ${followUpDateStr}\n` : ''}
PRESCRIBED MEDICINES:
--------------------------------------------------------------------
${medsText}

${rec.general_instructions ? `DOCTOR INSTRUCTIONS:\n${rec.general_instructions}\n` : ''}
====================================================================
Digitally Signed By: ${docName}
Verification Status: Digitally Verified Medical Record
====================================================================
`;

    // Direct text file download
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Medical_Record_${pName.replace(/\s+/g, '_')}_${recDate.replace(/\s+/g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Open Print Window for PDF export
    const printWin = window.open('', '_blank');
    if (printWin) {
      const medsHtml = (Array.isArray(rec.medicines) && rec.medicines.length > 0)
        ? rec.medicines.map((m, i) => `
            <tr>
              <td style="text-align: center; color: #475569; font-weight: 600;">${i + 1}</td>
              <td style="font-weight: 700; color: #0f172a;">${m.medicine_name || m.name}${m.strength ? ` (${m.strength})` : ''}</td>
              <td style="color: #334155;">${m.dosage || '1 Tablet'}</td>
              <td style="color: #334155;">${m.frequency || 'Once a day'}</td>
              <td style="color: #334155;">${m.duration || '5 Days'}</td>
              <td style="text-align: center; font-weight: 700; color: #0f172a;">${m.quantity || 1}</td>
              <td style="color: #475569;">${m.instructions || 'After food'}</td>
            </tr>
          `).join('')
        : `<tr><td colspan="7" style="text-align: center; color: #64748b; padding: 16px;">No prescribed medicines attached.</td></tr>`;

      const followUpHtml = followUpDateStr ? `
        <div style="background: #eff6ff; border: 1.5px solid #bfdbfe; padding: 10px 14px; border-radius: 8px;">
          <label style="font-size: 11px; font-weight: 800; color: #1e40af; text-transform: uppercase; display: block; margin-bottom: 2px;">Follow-up Date</label>
          <strong style="font-size: 14px; color: #1d4ed8;">${followUpDateStr}</strong>
        </div>
      ` : '';

      printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Medical Record - ${pName}</title>
          <style>
            @media print {
              body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
              .header-title { color: #000000 !important; }
            }
            body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; padding: 36px; color: #0f172a; background: #fff; line-height: 1.5; }
            .header-banner { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 24px; }
            .header-title { margin: 0 0 6px 0; font-size: 24px; font-weight: 900; color: #000000 !important; letter-spacing: 0.5px; text-transform: uppercase; }
            .header-sub { margin: 2px 0; font-size: 13px; color: #1e293b; font-weight: 600; }
            .header-meta { margin-top: 6px; font-size: 12px; color: #334155; display: flex; gap: 16px; flex-wrap: wrap; }
            .patient-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #cbd5e1; padding: 16px; border-radius: 12px; margin-bottom: 24px; }
            .patient-grid div { font-size: 13px; }
            .patient-grid label { font-size: 11px; font-weight: 800; color: #475569; text-transform: uppercase; display: block; margin-bottom: 2px; }
            .section-title { font-size: 16px; font-weight: 800; color: #0f172a; border-bottom: 2px solid #0d9488; padding-bottom: 6px; margin-bottom: 12px; margin-top: 20px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
            th, td { border: 1px solid #cbd5e1; padding: 9px 12px; text-align: left; }
            th { background: #f1f5f9; font-weight: 800; color: #334155; text-transform: uppercase; font-size: 11px; }
            .instructions-box { background: #fffbe6; border: 1px solid #ffe58f; padding: 14px; border-radius: 10px; margin-bottom: 24px; font-size: 13px; color: #434343; }
            .signature-section { margin-top: 36px; display: flex; justify-content: space-between; align-items: flex-end; border-top: 1px dashed #cbd5e1; padding-top: 16px; }
            .sig-font { font-family: cursive; font-size: 24px; color: #0f766e; font-weight: bold; border-bottom: 1.5px solid #0f766e; }
          </style>
        </head>
        <body>
          <div class="header-banner">
            <h1 class="header-title">MEDIPULSE MULTISPECIALTY CLINIC & CARE CENTER</h1>
            <p class="header-sub"><strong>${docName}</strong> (${docSpec})</p>
            <div class="header-meta">
              <span><strong>Email:</strong> ${docEmail}</span>
              <span><strong>Phone:</strong> ${docPhone}</span>
              <span><strong>Address:</strong> ${docAddress}</span>
            </div>
          </div>

          <div class="patient-grid">
            <div><label>Patient Name</label><strong>${pName}</strong></div>
            <div><label>Age / Gender</label><strong>${age} Yrs / ${gender}</strong></div>
            <div><label>Disease / Condition</label><strong>${disease}</strong></div>
            <div><label>Prescription Date</label><strong>${recDate}</strong></div>
            <div><label>Phone Number</label><strong>${phone}</strong></div>
            ${followUpHtml}
          </div>

          <div class="section-title">Prescribed Medicines</div>
          <table>
            <thead>
              <tr>
                <th style="text-align: center; width: 50px;">Sl. No.</th>
                <th>Medicine Name</th>
                <th>Dosage</th>
                <th>Frequency</th>
                <th>Duration</th>
                <th style="text-align: center; width: 65px;">Quantity</th>
                <th>Instruction</th>
              </tr>
            </thead>
            <tbody>
              ${medsHtml}
            </tbody>
          </table>

          ${rec.general_instructions ? `
            <div class="instructions-box">
              <strong style="color: #d48806; font-size: 11px; text-transform: uppercase; display: block; margin-bottom: 4px;">Doctor's Advice / Instructions:</strong>
              ${rec.general_instructions}
            </div>
          ` : ''}

          <div class="signature-section">
            <div>
              <span style="font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase;">Official Verification</span>
              <p style="margin: 2px 0 0; font-size: 12px; color: #10b981; font-weight: 700;">✓ Digitally Verified Medical Record</p>
            </div>
            <div style="text-align: right;">
              ${docSig ? `
                <img src="${docSig}" alt="Doctor Official Signature" style="max-height: 48px; max-width: 180px; object-fit: contain; margin-bottom: 4px;" />
              ` : `
                <div class="sig-font">${docName}</div>
              `}
              <p style="margin: 4px 0 0; font-weight: 800; font-size: 13px; color: #0f172a;">Authorized Doctor Signature</p>
            </div>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
        </html>
      `);
      printWin.document.close();
    }
  };

  return (
    <div className="ud-container">
      <div className="ud-blob ud-blob-1" />
      <div className="ud-blob ud-blob-2" />
      <div className="ud-blob ud-blob-3" />

      {/* ── Sidebar ── */}
      <UserSidebar
        activeItem={view}
        sidebarCollapsed={sidebarCollapsed}
        setSidebarCollapsed={setSidebarCollapsed}
        pendingAppts={pendingAppts}
        onViewChange={(v) => setView(v)}
        onBookClick={() => setIsBookModalOpen(true)}
      />

      {/* ── Main ── */}
      <main className={`ud-main${sidebarCollapsed ? ' collapsed' : ''}`}>

        {/* ── Hero ── */}
        <div className="ud-hero">
          <div className="ud-hero-accent" />
          <div className="ud-hero-left">
            <h1 className="ud-hero-title">
              Welcome back, <span className="ud-hero-name">{userName}</span>!
            </h1>
            <p className="ud-hero-sub">
              {greeting} &mdash; Here&apos;s your personalised health overview for today.
            </p>
          </div>
          <div className="ud-hero-right">
            <div className="ud-date">
              <CalendarDays size={14} style={{ color: '#0d9488', flexShrink: 0 }} />
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}
            </div>
            <ProfileDropdown onSelectView={(v) => setView(v)} />
          </div>
        </div>

        {/* ════════════ DASHBOARD VIEW ════════════ */}
        {view === VIEWS.DASHBOARD && (
          <>
            {/* Stats */}
            <section className="ud-stats-grid">
              {stats.map((s, i) => (
                <div key={i} className={`ud-stat-card ud-stat-card--${s.color}`}>
                  <div className="ud-stat-top">
                    <div className={`ud-stat-icon-wrapper ud-stat-icon-wrapper--${s.color}`}>{s.icon}</div>
                    <div className="ud-stat-badge"><ArrowUpRight size={14} /><span>{s.trend}</span></div>
                  </div>
                  <div className="ud-stat-bottom">
                    <span className="ud-stat-value">{s.value}</span>
                    <span className="ud-stat-label">{s.label}</span>
                    <span className="ud-stat-sub">Live from your records</span>
                  </div>
                  <div className="ud-stat-glow" />
                </div>
              ))}
            </section>

            {/* Welcome 10% Coupon Banner for New Users */}
            <WelcomeCouponBanner
              eligibility={couponEligibility}
              onOrderClick={() => navigate('/pharmacy')}
              onBookAppointmentClick={() => setIsBookModalOpen(true)}
            />

            {/* Live Referral Sign-ups & 5-Friend 10% Cart Discount Status */}
            {referralInfo && (referralInfo.referredUsers?.length > 0 || referralInfo.rewardsAvailable > 0) && (
              <section className="ud-section">
                <div className="ud-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                  <h2 className="ud-section-title">Referral Activity</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span className="ud-stat-badge">
                      {referralInfo.referralCount || 0} Joined ({(referralInfo.referralCount || 0) % 5}/5 toward 10% Cart Discount)
                    </span>
                    {referralInfo.rewardsAvailable > 0 && (
                      <Link
                        to="/cart"
                        style={{
                          background: '#0d9488',
                          color: '#ffffff',
                          padding: '6px 12px',
                          borderRadius: '10px',
                          fontSize: '12px',
                          fontWeight: 700,
                          textDecoration: 'none',
                        }}
                      >
                        10% Cart Discount Ready ({referralInfo.rewardsAvailable}) →
                      </Link>
                    )}
                    <Link to="/refer" style={{ color: '#0d9488', fontWeight: 700, fontSize: '13px', textDecoration: 'none' }}>
                      Details →
                    </Link>
                  </div>
                </div>
                <div className="ud-section-body">
                  <ul className="ud-activity-list">
                    {(referralInfo.referredUsers || []).slice(0, 5).map((friend, idx) => (
                      <li key={`${friend.name}-${idx}`} className="ud-activity-item">
                        <div className="ud-activity-dot ud-activity-dot--green" />
                        <div className="ud-activity-content">
                          <p className="ud-activity-title">
                            <strong>{friend.name}</strong> created an account using your referral
                          </p>
                          <div className="ud-activity-meta">
                            <Clock size={11} />
                            <span>{formatDate(friend.joinedAt)}</span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* Quick Actions */}
            <section className="ud-section">
              <div className="ud-section-header">
                <h2 className="ud-section-title">Quick Actions</h2>
              </div>
              <div className="ud-section-body">
                <div className="ud-actions-grid">
                  {quickActions.map((a, i) =>
                    a.action ? (
                      <button key={i} className={`ud-action-card ud-action-${a.color}`} onClick={a.action}>
                        <div className="ud-action-icon">{a.icon}</div>
                        <div className="ud-action-text"><strong>{a.label}</strong><span>{a.desc}</span></div>
                        <ArrowRight size={18} className="ud-action-arrow" />
                      </button>
                    ) : (
                      <Link key={i} to={a.to} className={`ud-action-card ud-action-${a.color}`}>
                        <div className="ud-action-icon">{a.icon}</div>
                        <div className="ud-action-text"><strong>{a.label}</strong><span>{a.desc}</span></div>
                        <ArrowRight size={18} className="ud-action-arrow" />
                      </Link>
                    )
                  )}
                </div>
              </div>
            </section>

            {/* Recent appointments + health tip */}
            <div className="ud-bottom-layout">
              <section className="ud-section">
                <div className="ud-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="ud-section-title">Recent Appointments</h2>
                  <button onClick={() => setView(VIEWS.APPOINTMENTS)}
                    style={{ background: 'none', border: 'none', color: '#0d9488', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    View all <ArrowRight size={13} />
                  </button>
                </div>
                <div className="ud-section-body">
                  {apptLoading ? (
                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      <Loader2 size={24} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                    </div>
                  ) : appointments.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      <CalendarCheck size={40} style={{ marginBottom: '1rem', opacity: 0.4 }} />
                      <p>No appointments yet. <button onClick={() => setIsBookModalOpen(true)} style={{ color: '#0d9488', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>Book one now →</button></p>
                    </div>
                  ) : (
                    <ul className="ud-activity-list">
                      {appointments.slice(0, 4).map((appt, i) => {
                        const cfg = STATUS_CONFIG[appt.status] || STATUS_CONFIG.pending;
                        return (
                          <li key={i} className="ud-activity-item">
                            <div className="ud-activity-dot" style={{ background: cfg.dot, boxShadow: `0 0 0 3px ${cfg.dot}33` }} />
                            <div className="ud-activity-content">
                              <p className="ud-activity-title">
                                Dr. {appt.doctor_id?.first_name} {appt.doctor_id?.last_name}
                                {appt.patient_id && <span style={{ color: '#94a3b8', fontWeight: 400 }}> — {appt.patient_id?.first_name}</span>}
                              </p>
                              <div className="ud-activity-meta">
                                <Clock size={11} />
                                <span>{formatDate(appt.appointment_date)} at {appt.appointment_time}</span>
                                <span className={`ud-activity-badge ud-badge-${cfg.color}`}>{cfg.label}</span>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              <section className="ud-section">
                <div className="ud-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 className="ud-section-title">Recent Orders</h2>
                  <button onClick={() => setView(VIEWS.ORDERS)}
                    style={{ background: 'none', border: 'none', color: '#0d9488', fontWeight: 700, fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    View all <ArrowRight size={13} />
                  </button>
                </div>
                <div className="ud-section-body">
                  {ordersLoading ? (
                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      <Loader2 size={24} style={{ animation: 'spin 1s linear infinite' }} />
                    </div>
                  ) : orders.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                      <Package size={40} style={{ marginBottom: '1rem', opacity: 0.4 }} />
                      <p>No recent orders. <Link to="/pharmacy" style={{ color: '#0d9488', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, textDecoration: 'none' }}>Order medicine →</Link></p>
                    </div>
                  ) : (
                    <ul className="ud-activity-list">
                      {orders.slice(0, 4).map((order, i) => {
                        const isDelivered = order.status === 'delivered';
                        const dotColor = isDelivered ? '#10b981' : order.status === 'paid' ? '#0d9488' : order.status === 'cancelled' ? '#ef4444' : '#f97316';
                        return (
                          <li key={i} className="ud-activity-item">
                            <div className="ud-activity-dot" style={{ background: dotColor, boxShadow: `0 0 0 3px ${dotColor}33` }} />
                            <div className="ud-activity-content">
                              <p className="ud-activity-title">
                                Order #{order._id.slice(-6).toUpperCase()}
                                <span style={{ color: '#94a3b8', fontWeight: 400 }}> — ₹{order.grand_total}</span>
                              </p>
                              <div className="ud-activity-meta">
                                <Clock size={11} />
                                <span>{formatDate(order.placed_at || order.createdAt)}</span>
                                <span className="ud-activity-badge" style={{
                                  background: isDelivered ? '#f0fdf4' : order.status === 'paid' ? '#ecfdf5' : '#fff7ed',
                                  color: isDelivered ? '#16a34a' : order.status === 'paid' ? '#10b981' : '#f97316'
                                }}>
                                  {order.status}
                                </span>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          </>
        )}

        {/* ════════════ APPOINTMENTS VIEW ════════════ */}
        {view === VIEWS.APPOINTMENTS && (
          <section className="ud-section">
            <div className="ud-section-header ud-appt-top-bar">
              <h2 className="ud-section-title">My Appointments</h2>
              <button className="ud-book-appt-btn" onClick={() => setIsBookModalOpen(true)}>
                <Plus size={16} /> Book New Appointment
              </button>
            </div>

            {/* Status (8 columns) & Date (4 columns) Filter Controls */}
            {(() => {
              const userStatusCounts = getStatusCounts(appointments, nowTime);
              const userDateCounts = getDateCounts(appointments, userApptFilter, nowTime);
              const hasActiveUserFilters = Boolean(userApptFilter !== 'all' || userDateFilter || userDatePreset);

              return (
                <div className="ud-appt-filters-wrap">
                  <div className="ud-appt-filter-tabs">
                    {APPOINTMENT_STATUS_TABS.map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setUserApptFilter(tab.key)}
                        className={`ud-appt-filter-btn${userApptFilter === tab.key ? ' active' : ''}`}
                      >
                        <span>{tab.label}</span>
                        <span className="ud-appt-filter-count">
                          {userStatusCounts[tab.key] || 0}
                        </span>
                      </button>
                    ))}
                    {hasActiveUserFilters && (
                      <button
                        type="button"
                        className="ud-appt-reset-btn"
                        onClick={() => {
                          setUserApptFilter('all');
                          setUserDateFilter('');
                          setUserDatePreset('');
                        }}
                      >
                        <RefreshCw size={13} /> Reset
                      </button>
                    )}
                  </div>

                  {/* Date Filter Columns: Calendar, Today, Upcoming, History */}
                  <div className="ud-appt-date-bar">
                    <div className="ud-date-input-wrap">
                      <CalendarDays size={15} className="ud-date-icon" />
                      <input
                        type="date"
                        value={userDateFilter}
                        onChange={(e) => {
                          setUserDateFilter(e.target.value);
                          if (e.target.value) setUserDatePreset('');
                        }}
                        className="ud-date-input"
                        aria-label="Filter appointments by calendar date"
                        title="Select calendar date"
                      />
                      {userDateFilter && (
                        <button
                          type="button"
                          className="ud-date-clear-btn"
                          onClick={() => setUserDateFilter('')}
                          title="Clear selected date"
                        >
                          <X size={13} />
                        </button>
                      )}
                    </div>

                    <div className="ud-date-presets">
                      {APPOINTMENT_DATE_TABS.map(tab => {
                        const isActive = userDatePreset === tab.key && !userDateFilter;
                        return (
                          <button
                            key={tab.key}
                            type="button"
                            className={`ud-date-pill${isActive ? ' active' : ''}`}
                            onClick={() => {
                              setUserDateFilter('');
                              setUserDatePreset(prev => (prev === tab.key ? '' : tab.key));
                            }}
                          >
                            <span>{tab.label}</span>
                            <span className="ud-date-count">{userDateCounts[tab.key] || 0}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}

            <div className="ud-section-body">
              {apptLoading ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                  <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
                  <p>Loading appointments…</p>
                </div>
              ) : appointments.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                  <CalendarCheck size={60} style={{ marginBottom: '1rem', opacity: 0.3 }} />
                  <h3 style={{ color: '#374151', marginBottom: '0.5rem' }}>No appointments yet</h3>
                  <p style={{ marginBottom: '1.5rem' }}>Book your first appointment to get started</p>
                  <button onClick={() => setIsBookModalOpen(true)}
                    style={{ background: '#0d9488', color: '#fff', border: 'none', borderRadius: '10px', padding: '12px 24px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <Plus size={16} /> Book Appointment
                  </button>
                </div>
              ) : (() => {
                const filteredUserAppointments = appointments.filter(appt =>
                  matchesAppointmentStatus(appt, userApptFilter, nowTime) &&
                  matchesAppointmentDate(appt, { selectedDate: userDateFilter, datePreset: userDatePreset }, nowTime)
                );

                if (filteredUserAppointments.length === 0) {
                  return (
                    <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                      <CalendarCheck size={52} style={{ marginBottom: '1rem', opacity: 0.35 }} />
                      <h3 style={{ color: '#374151', marginBottom: '0.5rem' }}>No matching appointments found</h3>
                      <p style={{ marginBottom: '1.25rem' }}>No appointments match the selected status or date filter.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setUserApptFilter('all');
                          setUserDateFilter('');
                          setUserDatePreset('');
                        }}
                        style={{ background: '#0d9488', color: '#fff', border: 'none', borderRadius: '10px', padding: '10px 20px', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Clear Filters
                      </button>
                    </div>
                  );
                }

                return (
                <div className="ud-appt-list">
                  {filteredUserAppointments.map((appt) => {
                    const effStatus = getEffectiveAppointmentStatus(appt, nowTime);
                    const cfg = STATUS_CONFIG[effStatus] || STATUS_CONFIG.pending;
                    const canCancel = (effStatus === 'pending' || effStatus === 'confirmed') && appt.payment_status !== 'paid';
                    const hasFollowUp = Boolean(appt.follow_up_date || appt.assigned_follow_up_date || (appt.follow_up_status && appt.follow_up_status !== 'none'));
                    const effFollowUpStatus = getEffectiveFollowUpStatus(appt);
                    const effFollowUpReason = getEffectiveFollowUpExpireReason(appt);
                    const followUpMeetTimeReached = isFollowUpMeetTimeReached(appt);
                    const isFollowUpDeadlinePassed = isDoctorAssignedFollowUpPassed(appt);

                    const hasNoticeBadge = appt.refund_status === 'refunded' ||
                      (appt.payment_status === 'paid' && appt.refund_status === 'pending') ||
                      (effStatus === 'expired' && appt.refund_status === 'not_applicable') ||
                      (appt.payment_status === 'paid');

                    const hasActionButtons = (effStatus === 'confirmed' && appt.payment_status !== 'paid' && appt.consultation_fee) ||
                      (effStatus === 'confirmed' && appt.payment_status === 'paid' && appt.consult_mode === 'online' && !appt.meet_time_end) ||
                      ((effStatus === 'confirmed' || effStatus === 'completed') && appt.payment_status === 'paid' && (appt.consult_mode === 'offline' || appt.consult_mode !== 'online')) ||
                      (effStatus === 'completed') ||
                      canCancel;

                    const showActionsBar = hasNoticeBadge || hasActionButtons;

                    return (
                      <div key={appt._id} className="ud-appt-card">
                        {/* ── Top Header Row ── */}
                        <div className="ud-appt-header">
                          <div className="ud-appt-header-left">
                            <div className="ud-appt-status-dot" style={{ background: cfg.dot, boxShadow: `0 0 0 4px ${cfg.dot}22` }} />
                            <div className="ud-appt-doc-info">
                              <h3 className="ud-appt-doc-name">
                                Dr. {appt.doctor_id?.first_name} {appt.doctor_id?.last_name}
                              </h3>
                              <span className="ud-appt-spec-badge">
                                {appt.doctor_id?.specialization || 'General'}
                              </span>
                            </div>
                          </div>

                          <div className="ud-appt-header-right">
                            {appt.consultation_fee && (
                              <div className="ud-appt-fee-box">
                                <span className="ud-appt-fee-val">₹{appt.consultation_fee}</span>
                                <span className="ud-appt-fee-lbl">fee</span>
                              </div>
                            )}
                            <span className="ud-appt-status-pill" style={{ background: `${cfg.dot}18`, color: cfg.dot }}>
                              {cfg.label}
                            </span>
                          </div>
                        </div>

                        {/* ── Details / Metadata Row ── */}
                        <div className="ud-appt-details">
                          {appt.patient_id && (
                            <div className="ud-appt-meta-item">
                              <User size={14} className="ud-appt-meta-icon" />
                              <span>{appt.patient_id?.first_name} {appt.patient_id?.last_name}</span>
                            </div>
                          )}
                          <div className="ud-appt-meta-item">
                            <Clock size={14} className="ud-appt-meta-icon" />
                            <span>{formatDate(appt.appointment_date)} at {appt.appointment_time}</span>
                          </div>
                          {appt.disease && (
                            <div className="ud-appt-meta-item">
                              <Stethoscope size={14} className="ud-appt-meta-icon" />
                              <span>{appt.disease}</span>
                            </div>
                          )}
                          {appt.consult_mode && (
                            <div className={`ud-appt-mode-pill ${appt.consult_mode}`}>
                              {appt.consult_mode === 'online' ? <Video size={12} /> : <MapPin size={12} />}
                              <span>{appt.consult_mode}</span>
                            </div>
                          )}
                        </div>

                        {/* Meeting Time Info — visible on completed appointments */}
                        {appt.status === 'completed' && (appt.meet_time_start || appt.meet_time_end) && (
                          <div className="ud-appt-meet-time-pill">
                            <Clock size={13} style={{ color: '#0d9488', flexShrink: 0 }} />
                            <span style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px' }}>
                              {appt.meet_time_start && (
                                <span>Started: <strong style={{ color: '#0f172a' }}>{new Date(appt.meet_time_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</strong></span>
                              )}
                              {appt.meet_time_start && appt.meet_time_end && <span style={{ color: '#cbd5e1' }}> · </span>}
                              {appt.meet_time_end && (
                                <span>Ended: <strong style={{ color: '#0f172a' }}>{new Date(appt.meet_time_end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}</strong></span>
                              )}
                              {appt.meet_time != null && (
                                <span style={{ color: '#0d9488', fontWeight: 700 }}> · {appt.meet_time} min</span>
                              )}
                            </span>
                          </div>
                        )}

                        {/* ── Actions & Status Notice Bar ── */}
                        {showActionsBar && (
                          <div className="ud-appt-actions-bar">
                            <div className="ud-appt-badges-left">
                              {appt.refund_status === 'refunded' ? (
                                <span className="ud-appt-notice-badge" style={{ background: '#ccfbf1', border: '1.5px solid #99f6e4', color: '#0f766e' }}>
                                  <CheckCircle2 size={13} /> 100% Refund Received (₹{appt.refund_amount || appt.consultation_fee})
                                </span>
                              ) : appt.payment_status === 'paid' && appt.refund_status === 'pending' ? (
                                <span className="ud-appt-notice-badge" style={{ background: '#fff7ed', border: '1.5px solid #fed7aa', color: '#c2410c' }}>
                                  <Clock size={13} /> 100% Refund Pending by Doctor
                                </span>
                              ) : effStatus === 'expired' && appt.refund_status === 'not_applicable' ? (
                                <span className="ud-appt-notice-badge" style={{ background: '#fef2f2', border: '1.5px solid #fecaca', color: '#dc2626' }}>
                                  <XCircle size={13} /> Expired (No Refund - Patient No-Show)
                                </span>
                              ) : appt.payment_status === 'paid' ? (
                                <span className="ud-appt-notice-badge" style={{ background: '#f0fdf4', border: '1.5px solid #86efac', color: '#16a34a' }}>
                                  <CheckCircle2 size={13} /> Payment Done
                                </span>
                              ) : null}
                            </div>

                            <div className="ud-appt-btns-right">
                              {/* Pay Now button — only for confirmed + unpaid */}
                              {effStatus === 'confirmed' && appt.payment_status !== 'paid' && appt.consultation_fee && (
                                <button
                                  onClick={() => openPaymentModal(appt)}
                                  className="ud-appt-action-btn"
                                  style={{ background: 'linear-gradient(135deg,#0d9488,#14b8a6)', color: '#fff', boxShadow: '0 4px 10px rgba(13,148,136,0.35)' }}
                                >
                                  <CreditCard size={14} /> Pay Now
                                </button>
                              )}

                              {effStatus === 'confirmed' && appt.payment_status === 'paid' && appt.consult_mode === 'online' && !appt.meet_time_end && (
                                isBeforeScheduledTime(appt) ? (
                                  <button
                                    disabled={true}
                                    title={`Join Video Call button will enable at scheduled time (${appt.appointment_time || ''})`}
                                    className="ud-appt-action-btn"
                                    style={{
                                      background: '#f3f4f6',
                                      border: '1px solid #e5e7eb',
                                      color: '#9ca3af',
                                      cursor: 'not-allowed',
                                      opacity: 0.75
                                    }}
                                  >
                                    <Clock size={14} /> Join Meet (Available at {appt.appointment_time || ''})
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleJoinVideoCall(appt._id)}
                                    className="ud-appt-action-btn"
                                    style={{
                                      background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                                      color: '#ffffff',
                                      boxShadow: '0 4px 10px rgba(37,99,235,0.35)'
                                    }}
                                  >
                                    <Video size={14} /> {appt.meet_time_start ? 'Rejoin Video Call' : 'Join Video Call'}
                                  </button>
                                )
                              )}

                              {(effStatus === 'confirmed' || effStatus === 'completed') && appt.payment_status === 'paid' && (appt.consult_mode === 'offline' || appt.consult_mode !== 'online') && (
                                <button
                                  onClick={() => openDoctorMapModal(appt)}
                                  className="ud-appt-action-btn"
                                  style={{
                                    background: '#f0fdfa',
                                    border: '1.5px solid #99f6e4',
                                    color: '#0d9488',
                                    boxShadow: '0 2px 6px rgba(13,148,136,0.15)'
                                  }}
                                >
                                  <MapPin size={14} /> View Clinic Map
                                </button>
                              )}

                              {/* Completed Consultation Prescription Actions */}
                              {effStatus === 'completed' && (
                                (patientPrescriptions.some(p => (p.appointment_id?._id || p.appointment_id) === appt._id) || appt.prescription_added) ? (
                                  <button
                                    onClick={() => handleViewPrescription(appt._id)}
                                    className="ud-appt-action-btn"
                                    style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#0d9488' }}
                                  >
                                    <FileText size={14} /> View Prescription
                                  </button>
                                ) : (
                                  <button
                                    disabled={true}
                                    className="ud-appt-action-btn"
                                    style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#94a3b8', cursor: 'not-allowed', opacity: 0.7 }}
                                    title="Doctor has not added prescription for this consultation yet"
                                  >
                                    <FileText size={14} /> Prescription Pending
                                  </button>
                                )
                              )}

                              {/* Cancel button */}
                              {canCancel && (
                                <button
                                  onClick={() => handleCancel(appt._id)}
                                  className="ud-appt-action-btn"
                                  style={{ background: '#fff5f5', border: '1px solid #fecaca', color: '#ef4444' }}
                                >
                                  <XCircle size={14} /> Cancel
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* ── Follow-up Status Box in User Panel ── */}
                        {hasFollowUp && (
                          <div className="ud-appt-followup-box">
                            <div className="ud-appt-followup-header">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <CalendarCheck size={16} style={{ color: '#0d9488' }} />
                                <span style={{ fontWeight: 800, fontSize: '13px', color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                                  Follow-up Consultation
                                </span>
                              </div>

                              {/* Follow-up Status Badges */}
                              {effFollowUpStatus === 'requested' && (
                                <span style={{ background: '#eff6ff', border: '1.5px solid #93c5fd', color: '#1d4ed8', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <Clock size={11} /> Follow-up Requested (Awaiting Doctor Response)
                                </span>
                              )}
                              {effFollowUpStatus === 'accepted' && (
                                <span style={{ background: '#ecfdf5', border: '1.5px solid #86efac', color: '#15803d', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <CheckCircle2 size={11} /> Follow-up Confirmed by Doctor
                                </span>
                              )}
                              {effFollowUpStatus === 'completed' && (
                                <span style={{ background: '#ecfdf5', border: '1.5px solid #86efac', color: '#15803d', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <CheckCircle2 size={11} /> Follow-up Meet Completed
                                </span>
                              )}
                              {effFollowUpStatus === 'rejected' && (
                                <span style={{ background: '#fff7ed', border: '1.5px solid #fed7aa', color: '#c2410c', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <XCircle size={11} /> Follow-up Request Rejected by Doctor
                                </span>
                              )}
                              {effFollowUpStatus === 'cancelled' && (
                                <span style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#b91c1c', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <AlertCircle size={11} /> Follow-up Cancelled by Doctor
                                </span>
                              )}
                              {effFollowUpStatus === 'expired' && (
                                <span style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', color: '#b91c1c', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <XCircle size={11} /> Follow-up Meet Expired
                                </span>
                              )}
                              {(!appt.follow_up_status || appt.follow_up_status === 'none') && (
                                <span style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 700 }}>
                                  Follow-up Eligible
                                </span>
                              )}
                            </div>

                            {/* Follow-up Details Grid */}
                            {(() => {
                              const hasRequestedMeet = Boolean((appt.follow_up_status && appt.follow_up_status !== 'none') || appt.follow_up_requested_at || (appt.follow_up_time && appt.follow_up_date));
                              return (
                                <div className="ud-appt-followup-grid" style={{
                                  display: 'grid',
                                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                                  gap: '10px',
                                  background: '#ffffff',
                                  padding: '10px 14px',
                                  borderRadius: '8px',
                                  border: '1px solid #ccfbf1',
                                  fontSize: '12px',
                                  marginTop: '6px'
                                }}>
                                  <div>
                                    <span style={{ color: '#0f766e', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                      Doctor Assigned Follow-up Date
                                    </span>
                                    <span style={{ fontWeight: 700, color: '#0f172a' }}>
                                      {formatDate(appt.assigned_follow_up_date || appt.follow_up_date) || 'Not scheduled'}
                                      {appt.assigned_follow_up_time && (
                                        <span style={{ fontSize: '11px', color: '#64748b', fontWeight: 500 }}> (Till {appt.assigned_follow_up_time})</span>
                                      )}
                                    </span>
                                  </div>

                                  <div>
                                    <span style={{ color: '#0f766e', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                      Recent Request Meet Date & Time
                                    </span>
                                    {hasRequestedMeet ? (
                                      <span style={{ fontWeight: 800, color: effFollowUpStatus === 'accepted' ? '#15803d' : effFollowUpStatus === 'requested' ? '#1d4ed8' : '#0f172a' }}>
                                        📅 {formatDate(appt.follow_up_date)} {appt.follow_up_time ? `at ${appt.follow_up_time}` : ''}
                                      </span>
                                    ) : (
                                      <span style={{ fontStyle: 'italic', color: '#64748b', fontWeight: 500 }}>
                                        Not yet requested
                                      </span>
                                    )}
                                  </div>

                                  <div>
                                    <span style={{ color: '#0f766e', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>
                                      Consultation Mode & Fee
                                    </span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                      <span style={{ textTransform: 'capitalize', color: '#0d9488', fontWeight: 700 }}>{appt.consult_mode}</span>
                                      <span style={{ color: '#16a34a', fontWeight: 700, background: '#dcfce7', padding: '1px 6px', borderRadius: '4px', fontSize: '11px' }}>Free / ₹0 (No Fee)</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })()}

                            {appt.follow_up_reason && (
                              <div style={{ marginTop: '6px', background: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '6px', padding: '6px 12px', fontSize: '12px', color: '#0f766e' }}>
                                <strong>My Request Note:</strong> {appt.follow_up_reason}
                              </div>
                            )}

                            {/* Expired Reason Box */}
                            {effFollowUpStatus === 'expired' && (
                              <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '8px', padding: '10px 14px', color: '#991b1b', fontSize: '12px', fontWeight: 600 }}>
                                ⚠️ <strong>Follow-up Status:</strong> {effFollowUpReason || 'Follow-up meet has expired.'}
                              </div>
                            )}

                            {/* Doctor Rejection/Cancellation Reason Box */}
                            {(effFollowUpStatus === 'rejected' || effFollowUpStatus === 'cancelled') && appt.follow_up_cancel_reason && (
                              <div style={{ background: '#fef2f2', border: '1.5px solid #fca5a5', borderRadius: '8px', padding: '10px 14px', color: '#991b1b', fontSize: '12px', fontWeight: 600 }}>
                                ❌ Doctor's Rejection/Cancellation Reason: "{appt.follow_up_cancel_reason}"
                              </div>
                            )}

                            {/* Active Confirmed Follow-up Actions */}
                            {effFollowUpStatus === 'accepted' && (
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginTop: '6px', padding: '10px 14px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  {appt.consult_mode === 'online' ? (
                                    appt.follow_up_doctor_joined ? (
                                      <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <CheckCircle2 size={13} /> Doctor has joined the follow-up meeting!
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <Clock size={13} /> Awaiting doctor to start video session
                                      </span>
                                    )
                                  ) : (
                                    appt.follow_up_patient_arrived ? (
                                      <span style={{ fontSize: '12px', color: '#16a34a', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <CheckCircle2 size={13} /> Marked arrived at doctor's clinic.
                                      </span>
                                    ) : (
                                      <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <MapPin size={13} /> Please visit clinic at scheduled date & time
                                      </span>
                                    )
                                  )}
                                </div>

                                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                  {appt.consult_mode === 'online' ? (
                                    !followUpMeetTimeReached ? (
                                      <button
                                        disabled={true}
                                        title={`Follow-up meeting starts at ${appt.follow_up_time || appt.appointment_time || ''}`}
                                        className="ud-appt-action-btn"
                                        style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', color: '#94a3b8', cursor: 'not-allowed', opacity: 0.75 }}
                                      >
                                        <Clock size={14} /> Join at {appt.follow_up_time || appt.appointment_time || 'scheduled time'}
                                      </button>
                                    ) : (
                                      <button
                                        onClick={() => handleJoinFollowUpVideoCall(appt._id)}
                                        className="ud-appt-action-btn"
                                        style={{ background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)', color: '#ffffff', boxShadow: '0 4px 10px rgba(37,99,235,0.35)' }}
                                      >
                                        <Video size={14} /> {appt.follow_up_patient_joined ? 'Rejoin Follow-up Video Call' : 'Join Follow-up Video Call'}
                                      </button>
                                    )
                                  ) : (
                                    <>
                                      {!appt.follow_up_patient_arrived && (
                                        <button
                                          onClick={() => handleMarkFollowUpArrived(appt._id)}
                                          className="ud-appt-action-btn"
                                          style={{ background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)', color: '#ffffff' }}
                                        >
                                          <MapPin size={14} /> I Have Arrived at Clinic
                                        </button>
                                      )}
                                      <button
                                        onClick={() => openDoctorMapModal(appt)}
                                        className="ud-appt-action-btn"
                                        style={{ background: '#f0fdfa', border: '1.5px solid #99f6e4', color: '#0d9488' }}
                                      >
                                        <MapPin size={14} /> Clinic Map
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Completed Follow-up Actions in User Panel */}
                            {effFollowUpStatus === 'completed' && (
                              <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {(() => {
                                  const hasFollowUpPresc = Boolean(
                                    appt.follow_up_prescription_status === 'added' ||
                                    appt.follow_up_prescription_id ||
                                    patientPrescriptions.some(p => (p.appointment_id?._id || p.appointment_id) === appt._id && (p.prescription_type === 'follow_up' || p.is_follow_up))
                                  );

                                  return hasFollowUpPresc ? (
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '8px 12px', background: '#ffffff', borderRadius: '8px', border: '1px solid #86efac' }}>
                                      <span style={{ fontSize: '12px', color: '#15803d', fontWeight: 700 }}>
                                        📋 Follow-up prescription attached
                                      </span>
                                      <button
                                        onClick={() => handleViewPrescription({ appointment_id: appt._id, _id: appt.follow_up_prescription_id || appt._id, prescription_type: 'follow_up' })}
                                        className="ud-appt-action-btn"
                                        style={{ background: '#f0fdf4', border: '1px solid #86efac', color: '#0d9488', fontWeight: 800 }}
                                      >
                                        <FileText size={14} /> View Follow-up Prescription
                                      </button>
                                    </div>
                                  ) : appt.follow_up_prescription_status === 'skipped' ? (
                                    <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <FileText size={14} color="#94a3b8" />
                                      <span>No prescription added</span>
                                    </div>
                                  ) : (
                                    <div style={{ padding: '8px 12px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '12px', fontWeight: 600 }}>
                                      ⏳ Follow-up meet completed. Awaiting doctor prescription.
                                    </div>
                                  );
                                })()}
                              </div>
                            )}

                            {/* Request Follow-up Button Logic */}
                            {(!appt.follow_up_status || appt.follow_up_status === 'none' || effFollowUpStatus === 'rejected' || effFollowUpStatus === 'expired') && (
                              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                                {!isFollowUpDeadlinePassed ? (
                                  <button
                                    onClick={() => openFollowUpModal(appt)}
                                    className="ud-appt-followup-btn"
                                    style={{
                                      background: 'linear-gradient(135deg,#0d9488,#14b8a6)', color: '#fff',
                                      border: 'none', borderRadius: '8px', padding: '8px 18px', fontWeight: 700,
                                      fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                                      boxShadow: '0 4px 12px rgba(13,148,136,0.3)'
                                    }}>
                                    <CalendarCheck size={14} /> {effFollowUpStatus === 'expired' ? 'Request Follow-Up Meet Again' : 'Request Free Follow-Up Meet'}
                                  </button>
                                ) : (
                                  <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '4px 8px' }}>
                                    <Clock size={12} /> Assigned follow-up date and time has passed
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                );
              })()}
            </div>
          </section>
        )}

        {/* ════════════ ORDERS VIEW ════════════ */}
        {view === VIEWS.ORDERS && (
          <section className="ud-section">
            <div className="ud-section-header">
              <h2 className="ud-section-title">My Orders</h2>
            </div>
            <div className="ud-section-body">
              {ordersLoading ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                  <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
                  <p>Loading orders…</p>
                </div>
              ) : orders.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                  <Package size={60} style={{ marginBottom: '1rem', opacity: 0.3 }} />
                  <h3 style={{ color: '#374151', marginBottom: '0.5rem' }}>No orders yet</h3>
                  <p style={{ marginBottom: '1.5rem' }}>Order medicines from our pharmacy</p>
                  <Link to="/pharmacy"
                    style={{ background: '#0d9488', color: '#fff', border: 'none', borderRadius: '10px', padding: '12px 24px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
                    <Pill size={16} /> Order Medicine
                  </Link>
                </div>
              ) : selectedOrderTarget && orders.find(o => o._id === selectedOrderTarget.orderId) ? (
                <OrderDetailsView
                  order={orders.find(o => o._id === selectedOrderTarget.orderId)}
                  itemIndex={selectedOrderTarget.itemIndex}
                  token={getToken()}
                  userProfile={userProfile}
                  onBack={() => setSelectedOrderTarget(null)}
                  onSelectItemIndex={(idx) =>
                    setSelectedOrderTarget(prev => (prev ? { ...prev, itemIndex: idx } : null))
                  }
                  onOrderUpdated={(updatedOrder) =>
                    setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o))
                  }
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
                      token={getToken()}
                      onOpenDetails={(orderId, itemIndex) => setSelectedOrderTarget({ orderId, itemIndex })}
                      onOrderUpdated={(updatedOrder) =>
                        setOrders(prev => prev.map(o => o._id === updatedOrder._id ? updatedOrder : o))
                      }
                      onTrackOrder={handleTrackItem}
                      onCancelOrder={handleCancelOrder}
                      onNeedHelp={handleNeedHelp}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ════════════ PROFILE VIEW ════════════ */}
        {view === VIEWS.PROFILE && (
          <section className="ud-section">
            <div className="ud-section-header"><h2 className="ud-section-title">My Profile</h2></div>
            <div className="ud-section-body">
              {userProfile ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Avatar row */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div style={{ position: 'relative', width: 92, height: 92, flexShrink: 0 }}>
                        {userProfile.profile_img ? (
                          <img
                            src={userProfile.profile_img}
                            alt="User Profile"
                            style={{
                              width: '100%', height: '100%', borderRadius: '50%',
                              objectFit: 'cover', border: '3.5px solid #0d9488',
                              boxShadow: '0 8px 24px rgba(13, 148, 136, 0.3)'
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '100%', height: '100%', borderRadius: '50%',
                            background: 'linear-gradient(135deg, #10b981, #0d9488)',
                            color: '#fff', fontSize: 36, fontWeight: 800,
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 8px 24px rgba(13, 148, 136, 0.3)'
                          }}>
                            {userProfile.first_name?.[0]?.toUpperCase()}
                          </div>
                        )}

                        {/* Dynamic + (Plus) overlay badge button for uploading/updating picture */}
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          title="Click to upload or update profile photo"
                          disabled={photoUploading}
                          style={{
                            position: 'absolute',
                            bottom: 2,
                            right: 2,
                            width: 32,
                            height: 32,
                            borderRadius: '50%',
                            background: '#0d9488',
                            color: '#ffffff',
                            border: '2.5px solid #ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.25)',
                            transition: 'all 0.15s ease-in-out',
                          }}
                          onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.15)'}
                          onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                        >
                          {photoUploading ? (
                            <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                          ) : (
                            <Plus size={16} strokeWidth={3} />
                          )}
                        </button>
                        <input
                          type="file"
                          ref={photoInputRef}
                          accept="image/*"
                          onChange={handlePhotoChange}
                          style={{ display: 'none' }}
                        />
                      </div>

                      {/* View Profile Picture Button */}
                      {userProfile.profile_img && (
                        <button
                          type="button"
                          onClick={() => setShowProfilePicModal(true)}
                          title="View full profile picture"
                          style={{
                            padding: '5px 14px',
                            borderRadius: '8px',
                            background: 'linear-gradient(135deg, #0d9488, #10b981)',
                            color: '#ffffff',
                            border: 'none',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            boxShadow: '0 2px 8px rgba(13,148,136,0.3)',
                            transition: 'all 0.15s ease-in-out',
                            whiteSpace: 'nowrap'
                          }}
                          onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(13,148,136,0.4)'; }}
                          onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(13,148,136,0.3)'; }}
                        >
                          <Eye size={14} /> View Photo
                        </button>
                      )}
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
                        {userProfile.first_name} {userProfile.last_name}
                      </h3>
                      <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '14px' }}>{userProfile.email}</p>
                    </div>
                  </div>

                  {/* Info grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                    {[
                      { label: 'First Name', value: userProfile.first_name },
                      { label: 'Last Name', value: userProfile.last_name },
                      { label: 'Email', value: userProfile.email },
                      { label: 'Phone', value: userProfile.phone || '—' },
                      { label: 'Address', value: userProfile.address || '—' },
                      { label: 'Account Status', value: userProfile.status || 'active' },
                      { label: 'Member Since', value: formatDate(userProfile.createdAt) },
                    ].map((row) => (
                      <div key={row.label} className="ud-profile-info-cell" style={{ background: '#f8fafc', borderRadius: '14px', padding: '1rem 1.25rem', border: '1.5px solid #e2e8f0' }}>
                        <div className="ud-profile-cell-label" style={{ fontSize: '11.5px', fontWeight: 700, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '4px' }}>{row.label}</div>
                        <div className="ud-profile-cell-val" style={{ fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>{row.value}</div>
                      </div>
                    ))}
                  </div>

                  {/* Family patients */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0f172a' }}>Family Patients</h4>
                      <button onClick={() => setIsBookModalOpen(true)}
                        style={{ background: '#f0fdfa', border: 'none', color: '#0d9488', fontWeight: 700, fontSize: '13px', cursor: 'pointer', padding: '6px 14px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Plus size={13} /> Add via Booking
                      </button>
                    </div>
                    {patientLoading ? (
                      <p style={{ color: '#94a3b8' }}>Loading…</p>
                    ) : patients.length === 0 ? (
                      <p style={{ color: '#94a3b8', fontSize: '14px' }}>No patients added yet. Add one when booking an appointment.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        {patients.map(p => (
                          <div key={p._id} className="ud-patient-mini-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '0.9rem 1.15rem' }}>
                            <div style={{ width: 40, height: 40, borderRadius: '12px', background: 'linear-gradient(135deg,#14b8a6,#0d9488)', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              {p.first_name?.[0]}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div className="ud-patient-mini-name" style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>{p.first_name} {p.last_name}</div>
                              <div className="ud-patient-mini-meta" style={{ fontSize: '13px', color: '#475569' }}>{p.relationship_to_user} • {p.gender} • {p.blood_group}</div>
                            </div>
                            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '12px', background: p.status === 'active' ? '#f0fdf4' : '#fef2f2', color: p.status === 'active' ? '#16a34a' : '#ef4444' }}>
                              {p.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Saved Addresses inside Profile */}
                  <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1.25rem' }}>
                    <AddressBookSection
                      token={getToken()}
                      onAddressesChanged={fetchProfile}
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div style={{ textAlign: 'center', color: '#94a3b8', padding: '3rem' }}>
                  <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
                </div>
              )}
            </div>
          </section>
        )}

      </main>

      <BookAppointmentModal
        isOpen={isBookModalOpen}
        onClose={handleBookClose}
      />

      {/* ── Prescription Record Modal ── */}
      {showPrescriptionModal && (
        <div className="ud-modal-overlay" onClick={() => setShowPrescriptionModal(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div className="ud-modal-card ud-dark-modal-card" onClick={e => e.stopPropagation()} style={{ background: '#fff', borderRadius: '20px', width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', border: '1px solid #e2e8f0' }}>
            <div style={{ background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: '#fff', padding: '1.5rem 2rem', borderRadius: '20px 20px 0 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '1px', textTransform: 'uppercase', color: '#99f6e4' }}>Official Prescription Record</span>
                <h2 style={{ margin: '4px 0 0', fontSize: '1.25rem', fontWeight: 800 }}>MEDIPULSE HEALTHCARE CENTER</h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {selectedPrescription && (
                  <button 
                    onClick={() => handleDownloadRecord(selectedPrescription)}
                    style={{ background: '#0f766e', border: 'none', color: '#fff', padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                  >
                    <Download size={15} /> Download Record
                  </button>
                )}
                <button onClick={() => setShowPrescriptionModal(false)} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: '#fff', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ padding: '2rem' }}>
              {prescriptionLoading ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                  <Loader2 size={32} style={{ animation: 'spin 1s linear infinite', marginBottom: '1rem' }} />
                  <p>Fetching prescription record...</p>
                </div>
              ) : selectedPrescription ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {/* Doctor Info */}
                  <div className="ud-presc-info-box" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                    <div>
                      <span className="ud-presc-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Attending Doctor</span>
                      <p className="ud-presc-val" style={{ margin: '2px 0 0', fontWeight: 800, color: '#0f172a' }}>
                        Dr. {selectedPrescription.doctor_id?.first_name} {selectedPrescription.doctor_id?.last_name}
                      </p>
                      <p className="ud-presc-spec" style={{ margin: '2px 0 0', fontSize: '12px', color: '#0d9488', fontWeight: 600 }}>
                        {selectedPrescription.doctor_id?.specialization || 'Specialist Doctor'}
                      </p>
                    </div>
                    <div>
                      <span className="ud-presc-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Patient Name</span>
                      <p className="ud-presc-val" style={{ margin: '2px 0 0', fontWeight: 800, color: '#0f172a' }}>
                        {selectedPrescription.patient_id?.first_name} {selectedPrescription.patient_id?.last_name}
                      </p>
                      <p className="ud-presc-sub" style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b', textTransform: 'capitalize' }}>
                        {selectedPrescription.patient_gender || selectedPrescription.gender || selectedPrescription.patient_id?.gender || 'Patient'}
                        {(() => {
                          const displayAge = selectedPrescription.patient_age || selectedPrescription.age || (selectedPrescription.patient_id?.dob ? Math.floor((new Date() - new Date(selectedPrescription.patient_id.dob)) / (365.25 * 24 * 60 * 60 * 1000)) : '') || selectedPrescription.patient_id?.age;
                          return displayAge ? ` (${displayAge} yrs)` : '';
                        })()}
                      </p>
                    </div>
                    <div>
                      <span className="ud-presc-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Prescribed Date</span>
                      <p className="ud-presc-val" style={{ margin: '2px 0 0', fontWeight: 800, color: '#0f172a' }}>
                        {formatDate(selectedPrescription.prescribed_date || selectedPrescription.createdAt)}
                      </p>
                    </div>
                    {selectedPrescription.follow_up_date && (
                      <div>
                        <span className="ud-presc-follow-label" style={{ fontSize: '11px', color: '#1e40af', fontWeight: 800, textTransform: 'uppercase' }}>Follow-up Date</span>
                        <p className="ud-presc-follow-val" style={{ margin: '2px 0 0', fontWeight: 800, color: '#1d4ed8' }}>
                          {formatDate(selectedPrescription.follow_up_date)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Prescribed Medicines Table */}
                  <div>
                    <h3 className="ud-presc-heading" style={{ fontSize: '15px', color: '#0f172a', fontWeight: 800, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Pill size={16} color="#0d9488" /> Prescribed Medicines
                    </h3>
                    {Array.isArray(selectedPrescription.medicines) && selectedPrescription.medicines.length > 0 ? (
                      <div className="ud-presc-table-wrap" style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflowX: 'auto' }}>
                        <table className="ud-presc-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                          <thead style={{ background: '#f1f5f9', color: '#334155' }}>
                            <tr>
                              <th style={{ padding: '10px 12px', textAlign: 'center', width: '50px' }}>Sl. No.</th>
                              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Medicine Name</th>
                              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Dosage</th>
                              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Frequency</th>
                              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Duration</th>
                              <th style={{ padding: '10px 12px', textAlign: 'center', width: '65px' }}>Quantity</th>
                              <th style={{ padding: '10px 12px', textAlign: 'left' }}>Instruction</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedPrescription.medicines.map((med, idx) => (
                              <tr key={idx} style={{ borderTop: '1px solid #e2e8f0' }}>
                                <td className="ud-presc-sl" style={{ padding: '10px 12px', textAlign: 'center', color: '#64748b', fontWeight: 600 }}>{idx + 1}</td>
                                <td className="ud-presc-med-name" style={{ padding: '10px 12px', fontWeight: 700, color: '#0f172a' }}>
                                  {med.medicine_name || 'Prescribed Medicine'}
                                  {med.strength ? <span style={{ fontSize: '11px', color: '#64748b', marginLeft: '4px', fontWeight: 400 }}>({med.strength})</span> : null}
                                </td>
                                <td style={{ padding: '10px 12px', color: '#334155' }}>{med.dosage || '1 Tablet'}</td>
                                <td style={{ padding: '10px 12px', color: '#334155' }}>{med.frequency || 'Once a day'}</td>
                                <td style={{ padding: '10px 12px', color: '#334155' }}>{med.duration || '5 Days'}</td>
                                <td className="ud-presc-qty" style={{ padding: '10px 12px', textAlign: 'center', fontWeight: 700, color: '#0f172a' }}>{med.quantity || 1}</td>
                                <td className="ud-presc-instr" style={{ padding: '10px 12px', color: '#475569', fontStyle: med.instructions ? 'normal' : 'italic' }}>
                                  {med.instructions || 'After food'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="ud-presc-empty" style={{ fontSize: '13px', color: '#64748b' }}>No prescribed medicines listed.</p>
                    )}
                  </div>

                  {/* Doctor Notes / Instructions */}
                  {selectedPrescription.general_instructions && (
                    <div className="ud-presc-notes-box" style={{ background: '#fffbe6', border: '1px solid #ffe58f', borderRadius: '12px', padding: '1rem' }}>
                      <span className="ud-presc-notes-title" style={{ fontSize: '11px', fontWeight: 800, color: '#d48806', textTransform: 'uppercase' }}>Doctor's Advice / Notes:</span>
                      <p className="ud-presc-notes-text" style={{ margin: '4px 0 0', fontSize: '13px', color: '#434343' }}>{selectedPrescription.general_instructions}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ textAlign: 'center', color: '#94a3b8' }}>No prescription details found.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ════════════ APPOINTMENT FEE PAYMENT MODAL ════════════ */}
      {showPaymentModal && paymentAppt && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)',
          zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
        }}>
          <div className="ud-dark-modal-card" style={{
            background: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '520px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden',
            border: '1px solid #e2e8f0', animation: 'fadeIn 0.2s ease-out'
          }}>
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
              color: '#ffffff', padding: '20px 24px', position: 'relative'
            }}>
              <button
                onClick={() => { setShowPaymentModal(false); setPaymentAppt(null); }}
                style={{
                  position: 'absolute', right: '16px', top: '16px', background: 'rgba(255,255,255,0.15)',
                  border: 'none', color: '#ffffff', borderRadius: '50%', width: '32px', height: '32px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <X size={18} />
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ background: 'rgba(255,255,255,0.2)', padding: '8px', borderRadius: '12px' }}>
                  <CreditCard size={22} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>Confirm Consultation Payment</h3>
                  <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#ccfbf1', opacity: 0.9 }}>
                    Complete your payment to finalize your booking
                  </p>
                </div>
              </div>
            </div>

            {/* Content Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Doctor & Appointment Summary Box */}
              <div className="ud-dark-modal-subbox" style={{
                background: '#f8fafc', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '16px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>
                      Dr. {paymentAppt.doctor_id?.first_name} {paymentAppt.doctor_id?.last_name}
                    </h4>
                    <span className="ud-presc-spec" style={{ fontSize: '12px', color: '#0d9488', fontWeight: 700 }}>
                      {paymentAppt.doctor_id?.specialization || 'Specialist'}
                    </span>
                  </div>
                  <span className="ud-dark-modal-badge" style={{
                    background: '#f0fdfa', color: '#0d9488', border: '1px solid #99f6e4',
                    padding: '3px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 800,
                    textTransform: 'uppercase'
                  }}>
                    {paymentAppt.consult_mode || 'offline'} Mode
                  </span>
                </div>

                <div className="ud-dark-modal-divider" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px', color: '#475569', borderTop: '1px solid #e2e8f0', paddingTop: '10px', marginTop: '10px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block', fontWeight: 700 }}>APPOINTMENT DATE</span>
                    <strong style={{ color: '#0f172a' }}>{formatDate(paymentAppt.appointment_date)}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block', fontWeight: 700 }}>SLOT TIME</span>
                    <strong style={{ color: '#0f172a' }}>{paymentAppt.appointment_time}</strong>
                  </div>
                </div>
              </div>

              {/* Payment Method Display */}
              <div>
                <label className="ud-dark-modal-label" style={{ fontSize: '13px', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '10px' }}>
                  Payment Method:
                </label>
                <div className="ud-dark-modal-selected-box" style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '14px 16px', borderRadius: '12px',
                  border: '2px solid #0d9488', background: '#f0fdfa'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '36px', height: '36px', borderRadius: '10px',
                      background: '#0d9488', color: '#ffffff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                      <CreditCard size={20} />
                    </div>
                    <div>
                      <strong style={{ display: 'block', fontSize: '14px', color: '#0f172a' }}>Online Digital Payment</strong>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>UPI, Cards, Net Banking, Wallets (Razorpay)</span>
                    </div>
                  </div>
                  <span className="ud-dark-selected-pill" style={{
                    background: '#0d9488', color: '#fff', fontSize: '11px', fontWeight: 800,
                    padding: '3px 10px', borderRadius: '12px', textTransform: 'uppercase'
                  }}>
                    Selected
                  </span>
                </div>
              </div>

              {/* 10% Welcome Coupon (if not already applied at booking) */}
              {!paymentAppt.coupon_code && couponEligibility?.firstAppointmentEligible && (() => {
                const rawFee = Number(paymentAppt.consultation_fee || 0);
                const disc = Math.round(rawFee * 0.10 * 100) / 100;
                return (
                  <CheckoutCouponCard
                    title="First Appointment Welcome Coupon"
                    couponCode={couponEligibility.couponCode || 'WELCOME10'}
                    discountAmount={disc}
                    applied={applyApptCoupon}
                    onToggle={() => setApplyApptCoupon(prev => !prev)}
                  />
                );
              })()}

              {/* Price Breakdown */}
              {(() => {
                const hasBookedCoupon = paymentAppt.coupon_code === 'WELCOME10' && Number(paymentAppt.discount_amount || 0) > 0;
                const canApplyModalCoupon = !paymentAppt.coupon_code && Boolean(couponEligibility?.firstAppointmentEligible) && applyApptCoupon;
                const baseFee = hasBookedCoupon && paymentAppt.original_fee > 0
                  ? Number(paymentAppt.original_fee)
                  : Number(paymentAppt.consultation_fee || 0);
                const discAmt = hasBookedCoupon
                  ? Number(paymentAppt.discount_amount)
                  : (canApplyModalCoupon ? Math.round(baseFee * 0.10 * 100) / 100 : 0);
                const finalTotal = Math.max(0, Number((baseFee - discAmt).toFixed(2)));
                return (
                  <div className="ud-dark-modal-subbox" style={{
                    background: '#f1f5f9', borderRadius: '12px', padding: '14px 16px',
                    display: 'flex', flexDirection: 'column', gap: '8px'
                  }}>
                    <div className="ud-dark-modal-fee-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#475569' }}>
                      <span>Consultation Fee</span>
                      <span>₹{baseFee}</span>
                    </div>
                    {discAmt > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#0d9488', fontWeight: 700 }}>
                        <span>10% Welcome Coupon (WELCOME10)</span>
                        <span>-₹{discAmt.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="ud-dark-modal-fee-row" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#475569' }}>
                      <span>Convenience & Taxes</span>
                      <span style={{ color: '#16a34a', fontWeight: 700 }}>FREE</span>
                    </div>
                    <div className="ud-dark-modal-total" style={{
                      display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800,
                      color: '#0f172a', borderTop: '1px solid #cbd5e1', paddingTop: '8px', marginTop: '4px'
                    }}>
                      <span>Total Amount</span>
                      <span className="ud-presc-spec" style={{ color: '#0d9488' }}>₹{finalTotal}</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="ud-dark-modal-footer" style={{
              padding: '16px 24px 20px', background: '#f8fafc', borderTop: '1px solid #e2e8f0',
              display: 'flex', justifyContent: 'flex-end', gap: '12px'
            }}>
              <button
                disabled={processingPayment}
                onClick={() => { setShowPaymentModal(false); setPaymentAppt(null); setApplyApptCoupon(false); }}
                className="ud-dark-modal-cancel"
                style={{
                  padding: '10px 20px', borderRadius: '10px', border: '1px solid #cbd5e1',
                  background: '#ffffff', color: '#475569', fontWeight: 700, fontSize: '14px',
                  cursor: 'pointer', transition: 'all 0.15s'
                }}
              >
                Cancel
              </button>

              <button
                disabled={processingPayment}
                onClick={handleConfirmPayment}
                style={{
                  padding: '10px 24px', borderRadius: '10px', border: 'none',
                  background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                  color: '#ffffff', fontWeight: 800, fontSize: '14px', cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(13, 148, 136, 0.3)', display: 'flex', alignItems: 'center', gap: '8px'
                }}
              >
                {processingPayment ? (
                  <>
                    <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Processing...
                  </>
                ) : (() => {
                  const hasBookedCoupon = paymentAppt.coupon_code === 'WELCOME10' && Number(paymentAppt.discount_amount || 0) > 0;
                  const canApplyModalCoupon = !paymentAppt.coupon_code && Boolean(couponEligibility?.firstAppointmentEligible) && applyApptCoupon;
                  const baseFee = hasBookedCoupon && paymentAppt.original_fee > 0
                    ? Number(paymentAppt.original_fee)
                    : Number(paymentAppt.consultation_fee || 0);
                  const discAmt = hasBookedCoupon
                    ? Number(paymentAppt.discount_amount)
                    : (canApplyModalCoupon ? Math.round(baseFee * 0.10 * 100) / 100 : 0);
                  const finalTotal = Math.max(0, Number((baseFee - discAmt).toFixed(2)));
                  return (
                    <>
                      <Check size={16} /> Pay ₹{finalTotal} Now
                    </>
                  );
                })()}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== FREE FOLLOW-UP REQUEST MODAL ==================== */}
      {showFollowUpModal && followUpAppt && (() => {
        const docObj = (typeof followUpAppt.doctor_id === 'object' && followUpAppt.doctor_id) 
          ? followUpAppt.doctor_id 
          : {};
        const docName = docObj.first_name ? `Dr. ${docObj.first_name} ${docObj.last_name || ''}` : 'Doctor Specialist';
        const docSpec = docObj.specialization || followUpAppt.specialization || 'General Specialist';

        return (
          <div style={{
            position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)',
            zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px'
          }} onClick={() => setShowFollowUpModal(false)}>
            <div className="ud-dark-modal-card" style={{
              background: '#ffffff', borderRadius: '20px', width: '100%', maxWidth: '520px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', overflow: 'hidden', border: '1px solid #e2e8f0'
            }} onClick={e => e.stopPropagation()}>
              <div style={{
                background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                color: '#ffffff', padding: '20px 24px', position: 'relative'
              }}>
                <button
                  onClick={() => setShowFollowUpModal(false)}
                  style={{
                    position: 'absolute', right: '16px', top: '16px', background: 'rgba(255,255,255,0.15)',
                    border: 'none', color: '#ffffff', borderRadius: '50%', width: '32px', height: '32px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                  }}
                >
                  <X size={18} />
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ background: 'rgba(255,255,255,0.2)', padding: '8px', borderRadius: '12px' }}>
                    <CalendarCheck size={22} color="#ffffff" />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>Request Follow-Up Consultation</h3>
                    <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#ccfbf1' }}>
                      Free Follow-Up consultation booking (No Payment Required)
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleConfirmFollowUpRequest}>
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  
                  {/* Doctor & Fee Summary Card */}
                  <div className="ud-dark-modal-selected-box" style={{ background: '#f0fdfa', border: '1.5px solid #99f6e4', borderRadius: '14px', padding: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0f172a' }}>{docName}</h4>
                        <span className="ud-presc-spec" style={{ fontSize: '12px', color: '#0d9488', fontWeight: 700 }}>{docSpec}</span>
                      </div>
                      <span className="ud-dark-free-badge" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '4px 10px', borderRadius: '12px', fontSize: '11px', fontWeight: 800 }}>
                        FREE (₹0 Fee)
                      </span>
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569', marginTop: 8 }}>
                      Primary Reason: <strong>{followUpAppt.disease || 'General Consultation'}</strong>
                      {followUpAppt.consult_mode && <span> · Mode: <strong style={{ textTransform: 'capitalize' }}>{followUpAppt.consult_mode}</strong></span>}
                    </div>
                  </div>

                  {/* Date Selector */}
                  {(() => {
                    const todayStr = new Date().toISOString().split('T')[0];
                    const presDateStr = followUpAppt.appointment_date ? new Date(followUpAppt.appointment_date).toISOString().split('T')[0] : (followUpAppt.prescribed_date ? new Date(followUpAppt.prescribed_date).toISOString().split('T')[0] : '');
                    const minDateStr = (presDateStr && presDateStr > todayStr) ? presDateStr : todayStr;
                    const assignedDocDate = followUpAppt.assigned_follow_up_date || followUpAppt.follow_up_date;
                    const maxDateStr = assignedDocDate ? new Date(assignedDocDate).toISOString().split('T')[0] : '';
                    return (
                      <div>
                        <label className="ud-dark-modal-label" style={{ fontSize: '13px', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '6px' }}>
                          Select Follow-Up Date *
                        </label>
                        <input
                          type="date"
                          required
                          min={minDateStr}
                          max={maxDateStr || undefined}
                          value={followUpForm.follow_up_date}
                          onChange={e => setFollowUpForm({ ...followUpForm, follow_up_date: e.target.value })}
                          style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '14px', outline: 'none', boxSizing: 'border-box' }}
                        />
                        {maxDateStr && (
                          <span style={{ fontSize: '11px', color: '#0d9488', marginTop: '4px', display: 'block', fontWeight: 600 }}>
                            Allowed dates: between prescription date and doctor's scheduled follow-up date ({formatDate(maxDateStr)}).
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {/* Time Slot Picker */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="ud-dark-modal-label" style={{ fontSize: '13px', fontWeight: 800, color: '#334155', margin: 0 }}>
                        Select Time Slot (30 Mins) *
                      </label>
                      {loadingFollowUpSlots && (
                        <span style={{ fontSize: 11, color: '#0d9488', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} /> Checking slots...
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(85px, 1fr))', gap: '8px', maxHeight: '140px', overflowY: 'auto', paddingRight: '2px' }}>
                      {SLOT_TIMES.map(t24 => {
                        const isBooked = isSlotBooked(t24, followUpBookedSlots);
                        const isPassed = isSlotPassed(followUpForm.follow_up_date, t24);
                        const isDisabled = isBooked || isPassed;
                        const isSelected = followUpForm.follow_up_time === t24;
                        return (
                          <button
                            key={t24}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => !isDisabled && setFollowUpForm({ ...followUpForm, follow_up_time: t24 })}
                            className={`ud-slot-btn${isSelected ? ' selected' : isBooked ? ' booked' : isPassed ? ' passed' : ''}`}
                            style={{
                              padding: '8px 4px', borderRadius: '8px',
                              border: `1.5px solid ${isSelected ? '#0d9488' : isBooked ? '#fecdd3' : isDisabled ? '#e2e8f0' : '#cbd5e1'}`,
                              fontSize: '12px', fontWeight: 700,
                              cursor: isDisabled ? 'not-allowed' : 'pointer',
                              background: isSelected ? '#0d9488' : isBooked ? '#fff1f2' : isPassed ? '#f1f5f9' : '#ffffff',
                              color: isSelected ? '#ffffff' : isBooked ? '#e11d48' : isPassed ? '#94a3b8' : '#334155',
                              opacity: isDisabled && !isBooked ? 0.6 : 1, transition: 'all 0.15s',
                              textDecoration: isBooked ? 'line-through' : 'none',
                            }}
                          >
                            {t24}
                            {isBooked && <span style={{ display: 'block', fontSize: '9px', fontWeight: 800, color: '#e11d48' }}>Booked</span>}
                            {!isBooked && isPassed && <span style={{ display: 'block', fontSize: '9px', color: '#94a3b8' }}>Passed</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Notes / Reason */}
                  <div>
                    <label className="ud-dark-modal-label" style={{ fontSize: '13px', fontWeight: 800, color: '#334155', display: 'block', marginBottom: '6px' }}>
                      Follow-Up Reason / Query Details <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <textarea
                      rows={2}
                      required
                      placeholder="e.g. Post-medication review, progress updates..."
                      value={followUpForm.follow_up_reason}
                      onChange={e => setFollowUpForm({ ...followUpForm, follow_up_reason: e.target.value })}
                      style={{ width: '100%', padding: '10px 14px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>

                </div>

                <div className="ud-dark-modal-footer" style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                  <button type="button" onClick={() => setShowFollowUpModal(false)}
                    className="ud-dark-modal-cancel"
                    style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#ffffff', color: '#475569', fontWeight: 700, fontSize: '14px', cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button type="submit" disabled={submittingFollowUp}
                    style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)', color: '#ffffff', fontWeight: 800, fontSize: '14px', cursor: 'pointer', boxShadow: '0 4px 12px rgba(13,148,136,0.3)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {submittingFollowUp ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Submitting...</> : <><CalendarCheck size={16} /> Submit Free Follow-Up Request</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Doctor Location Map Modal */}
      <DoctorLocationMapModal
        isOpen={showDoctorMapModal}
        onClose={() => setShowDoctorMapModal(false)}
        doctor={selectedApptForMap?.doctor_id}
        appointment={selectedApptForMap}
      />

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
        STATUS_CONFIG={ORDER_STATUS_CONFIG}
        TRACKING_STEPS={TRACKING_STEPS}
      />

      {/* ==================== VIEW PROFILE PICTURE MODAL ==================== */}
      {showProfilePicModal && userProfile?.profile_img && (
        <div
          onClick={() => setShowProfilePicModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(0, 0, 0, 0.85)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(8px)',
            cursor: 'pointer',
            animation: 'fadeIn 0.2s ease-out'
          }}
        >
          <button
            onClick={() => setShowProfilePicModal(false)}
            style={{
              position: 'absolute',
              top: 20,
              right: 24,
              background: 'rgba(255,255,255,0.15)',
              border: '1px solid rgba(255,255,255,0.25)',
              borderRadius: '50%',
              width: 40,
              height: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#ffffff',
              transition: 'all 0.15s'
            }}
            onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.3)'}
            onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
          >
            <X size={20} />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '1rem'
            }}
          >
            <img
              src={userProfile.profile_img}
              alt="User Profile Picture"
              style={{
                maxWidth: '90vw',
                maxHeight: '80vh',
                borderRadius: '16px',
                objectFit: 'contain',
                boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
                border: '3px solid rgba(255,255,255,0.15)',
              }}
            />
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: 700, margin: 0 }}>
              {userProfile.first_name} {userProfile.last_name} &bull; Profile Picture
            </p>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

const TRACK_STEP_HINTS = {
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
              const isStepCompleted = stepVal >= stepConfig.step;
              const isStepCurrent = stepVal === stepConfig.step;

              const stepTime = getStepTime(stepKey);
              const stepPlace = getStepPlace(stepKey);
              const timeText = stepTime
                ? new Date(stepTime).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : '';

              const nextStepKey = TRACKING_STEPS[i + 1];
              const isLineFilled = nextStepKey && stepVal >= STATUS_CONFIG[nextStepKey].step;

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
                      {TRACK_STEP_HINTS[stepKey] ? `${TRACK_STEP_HINTS[stepKey]} • ` : ''}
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

export default UserDashboard;
