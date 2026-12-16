/**
 * Shared real-time status & date filtering helpers for appointments
 * across Admin, Doctor, Pharmacist, and User portals.
 */

export const APPOINTMENT_STATUS_TABS = [
  { key: 'all', label: 'All', color: '#0d9488' },
  { key: 'pending', label: 'Pending', color: '#3b82f6' },
  { key: 'confirmed', label: 'Confirmed', color: '#0d9488' },
  { key: 'completed', label: 'Completed', color: '#10b981' },
  { key: 'follow_up', label: 'Follow-up', color: '#8b5cf6' },
  { key: 'expired', label: 'Expired', color: '#d97706' },
  { key: 'cancelled', label: 'Cancelled', color: '#f43f5e' },
  { key: 'rejected', label: 'Rejected', color: '#f97316' },
];

export const APPOINTMENT_DATE_TABS = [
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'history', label: 'History' },
];

export const toLocalDateKey = (dateInput = new Date()) => {
  if (!dateInput) return '';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const toAppointmentDateKey = (dateInput) => {
  if (!dateInput) return '';
  const str = String(dateInput).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str) && (str.length === 10 || str.includes('T00:00:00'))) {
    return str.slice(0, 10);
  }
  return toLocalDateKey(dateInput);
};

export const parseAppointmentDateTime = (appt) => {
  if (!appt?.appointment_date || !appt?.appointment_time) return null;
  const dateKey = toAppointmentDateKey(appt.appointment_date);
  if (!dateKey) return null;
  const [y, m, day] = dateKey.split('-').map(Number);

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

  return new Date(y, (m || 1) - 1, day || 1, hours, minutes, 0, 0);
};

export const getEffectiveAppointmentStatus = (appt, nowTime = new Date()) => {
  const st = (appt?.status || 'pending').toLowerCase().trim();
  if (['completed', 'cancelled', 'rejected', 'expired'].includes(st)) return st;

  const scheduled = parseAppointmentDateTime(appt);
  if (scheduled) {
    if (st === 'pending' && nowTime > scheduled) {
      return 'expired';
    }
    if (st === 'confirmed') {
      const expireCutoff = new Date(scheduled.getTime() + 30 * 60 * 1000);
      if (!appt.meet_time_start && nowTime > expireCutoff) {
        return 'expired';
      }
      if ((appt.payment_status || 'pending').toLowerCase() !== 'paid' && nowTime > expireCutoff) {
        return 'expired';
      }
    }
  }
  return st;
};

export const hasAppointmentFollowUp = (appt) =>
  Boolean(
    appt?.follow_up_date ||
    appt?.assigned_follow_up_date ||
    (appt?.follow_up_status && appt.follow_up_status !== 'none')
  );

export const matchesAppointmentStatus = (appt, statusFilter = 'all', nowTime = new Date()) => {
  const normalized = (statusFilter || 'all').toLowerCase().trim();
  if (normalized === 'all') return true;
  if (normalized === 'follow_up') return hasAppointmentFollowUp(appt);
  return getEffectiveAppointmentStatus(appt, nowTime) === normalized;
};

export const matchesAppointmentDate = (appt, { selectedDate = '', datePreset = '' } = {}, nowTime = new Date()) => {
  const apptKey = toAppointmentDateKey(appt?.appointment_date);
  if (!apptKey) return !selectedDate && !datePreset;

  if (selectedDate) {
    return apptKey === selectedDate;
  }

  const todayKey = toLocalDateKey(nowTime);
  if (datePreset === 'today') return apptKey === todayKey;
  if (datePreset === 'upcoming') return apptKey > todayKey;
  if (datePreset === 'history') return apptKey < todayKey;
  return true;
};

export const getStatusCounts = (appointments = [], nowTime = new Date()) => {
  const counts = {
    all: appointments.length,
    pending: 0,
    confirmed: 0,
    completed: 0,
    follow_up: 0,
    expired: 0,
    cancelled: 0,
    rejected: 0,
  };

  for (const appt of appointments) {
    const eff = getEffectiveAppointmentStatus(appt, nowTime);
    if (eff in counts) counts[eff] += 1;
    if (hasAppointmentFollowUp(appt)) counts.follow_up += 1;
  }

  return counts;
};

export const getDateCounts = (appointments = [], statusFilter = 'all', nowTime = new Date()) => {
  const todayKey = toLocalDateKey(nowTime);
  const counts = { today: 0, upcoming: 0, history: 0 };

  for (const appt of appointments) {
    if (!matchesAppointmentStatus(appt, statusFilter, nowTime)) continue;
    const apptKey = toAppointmentDateKey(appt?.appointment_date);
    if (!apptKey) continue;
    if (apptKey === todayKey) counts.today += 1;
    else if (apptKey > todayKey) counts.upcoming += 1;
    else counts.history += 1;
  }

  return counts;
};
