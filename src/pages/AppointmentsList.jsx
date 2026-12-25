import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { confirmAction } from '../components/ConfirmModal';
import { Search, X, CalendarDays, RefreshCw } from 'lucide-react';
import {
  APPOINTMENT_STATUS_TABS,
  APPOINTMENT_DATE_TABS,
  getEffectiveAppointmentStatus,
  matchesAppointmentStatus,
  matchesAppointmentDate,
  getStatusCounts,
  getDateCounts,
} from '../utils/appointmentFilters';
import './AppointmentsList.css';

const AppointmentsList = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [datePreset, setDatePreset] = useState('');
  const [nowTime, setNowTime] = useState(() => new Date());

  const fetchAppointments = useCallback(async (isPolling = false) => {
    if (!isPolling) setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_URL}/appointment/adminAll`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setAppointments(data.appointments || []);
        setError('');
      } else if (!isPolling) {
        setError(data.message || 'Failed to fetch appointments');
      }
    } catch (err) {
      if (!isPolling) setError(err.message);
    } finally {
      if (!isPolling) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAppointments(false);
    const pollInterval = setInterval(() => fetchAppointments(true), 5000);
    const clockInterval = setInterval(() => setNowTime(new Date()), 5000);
    return () => {
      clearInterval(pollInterval);
      clearInterval(clockInterval);
    };
  }, [fetchAppointments]);

  const handleCancel = async (id) => {
    const confirmed = await confirmAction({
      title: 'Cancel Appointment',
      message: 'Cancel this appointment?',
      confirmText: 'Yes, Cancel',
      cancelText: 'Keep',
    });
    if (!confirmed) return;
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${import.meta.env.VITE_URL}/appointment/admin/${id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setAppointments(prev => prev.map(app => app._id === id ? { ...app, status: 'cancelled' } : app));
        toast.success('Appointment cancelled successfully');
      } else {
        toast.error(data.message || 'Failed to cancel');
      }
    } catch (err) { 
      toast.error(err.message); 
    }
  };

  const doctorName = (a) => a.doctor_id?.first_name ? `Dr. ${a.doctor_id.first_name} ${a.doctor_id.last_name}` : '—';
  const patientName = (a) => a.patient_id?.first_name ? `${a.patient_id.first_name} ${a.patient_id.last_name}` : '—';
  const bookedBy = (a) => a.booked_by?.first_name ? `${a.booked_by.first_name} ${a.booked_by.last_name}` : '—';

  const statusCounts = getStatusCounts(appointments, nowTime);
  const dateCounts = getDateCounts(appointments, statusFilter, nowTime);

  const statusOptions = APPOINTMENT_STATUS_TABS.map(tab => ({
    key: tab.key,
    label: tab.label,
    count: statusCounts[tab.key] || 0,
  }));

  // Filtering Logic
  const filteredAppointments = appointments.filter(app => {
    // 1. Status Filter
    if (!matchesAppointmentStatus(app, statusFilter, nowTime)) return false;

    // 2. Date Filter (Calendar, Today, Upcoming, History)
    if (!matchesAppointmentDate(app, { selectedDate, datePreset }, nowTime)) return false;

    // 3. Search Filter (Doctor or Patient)
    if (!searchTerm.trim()) return true;

    const query = searchTerm.toLowerCase().trim();
    const cleanQuery = query.replace(/^(dr\.|dr\s+|doctor\s+)/i, '').trim();

    const dName = doctorName(app).toLowerCase();
    const pName = patientName(app).toLowerCase();
    const bName = bookedBy(app).toLowerCase();
    const diseaseStr = (app.disease || '').toLowerCase();
    const apptId = (app._id || '').toLowerCase();

    return dName.includes(query) || (cleanQuery && dName.includes(cleanQuery)) || 
           pName.includes(query) || bName.includes(query) || 
           diseaseStr.includes(query) || apptId.includes(query);
  });

  const hasActiveFilters = Boolean(searchTerm || statusFilter !== 'all' || selectedDate || datePreset);

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setSelectedDate('');
    setDatePreset('');
  };

  if (loading) return <div className="appointments-list-container"><p className="al-loading">Loading appointments...</p></div>;
  if (error) return <div className="appointments-list-container"><p className="al-error">Error: {error}</p></div>;

  return (
    <div className="appointments-list-container">
      {/* Header */}
      <div className="appointments-header">
        <div className="al-title-box">
          <h2>Appointments Management</h2>
          <p className="al-subtitle">Search, view, and manage all patient & doctor appointments.</p>
        </div>
        <span className="appointments-count">{appointments.length} Total Appointments</span>
      </div>

      {/* Search & Status Filter Controls */}
      <div className="al-controls-card">
        <div className="al-search-box">
          <Search className="al-search-icon" size={18} />
          <input
            type="text"
            placeholder="Search by doctor name (e.g. Dr. Somnath) or patient name (e.g. Subham)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button className="al-clear-btn" onClick={() => setSearchTerm('')} title="Clear search">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Status Tabs (8 columns) */}
        <div className="al-tabs-bar">
          {statusOptions.map(opt => (
            <button
              key={opt.key}
              className={`al-tab-btn ${statusFilter === opt.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(opt.key)}
            >
              <span>{opt.label}</span>
              <span className="al-tab-count">{opt.count}</span>
            </button>
          ))}
          {hasActiveFilters && (
            <button className="al-reset-btn" onClick={resetFilters} title="Reset filters">
              <RefreshCw size={14} /> Reset
            </button>
          )}
        </div>

        {/* Date Filter Columns (Calendar, Today, Upcoming, History) */}
        <div className="al-date-bar">
          <div className="al-date-input-wrap">
            <CalendarDays size={16} className="al-date-icon" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                if (e.target.value) setDatePreset('');
              }}
              className="al-date-input"
              aria-label="Filter appointments by calendar date"
              title="Select calendar date"
            />
            {selectedDate && (
              <button
                type="button"
                className="al-date-clear-btn"
                onClick={() => setSelectedDate('')}
                title="Clear selected date"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="al-date-presets">
            {APPOINTMENT_DATE_TABS.map(tab => {
              const isActive = datePreset === tab.key && !selectedDate;
              return (
                <button
                  key={tab.key}
                  type="button"
                  className={`al-date-pill ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedDate('');
                    setDatePreset(prev => (prev === tab.key ? '' : tab.key));
                  }}
                >
                  <span>{tab.label}</span>
                  <span className="al-date-count">{dateCounts[tab.key] || 0}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Results Counter Bar */}
      <div className="al-results-info">
        <span>Showing <strong>{filteredAppointments.length}</strong> of {appointments.length} appointments</span>
        {searchTerm && <span> &bull; Filtered by doctor/patient: "<strong>{searchTerm}</strong>"</span>}
        {(selectedDate || datePreset) && (
          <span> &bull; Date: <strong style={{ textTransform: 'capitalize' }}>{selectedDate || datePreset}</strong></span>
        )}
      </div>

      {/* Table Column Headers */}
      <div className="al-table-header">
        <span>Doctor</span>
        <span>Patient</span>
        <span>Booked By</span>
        <span>Date</span>
        <span>Time</span>
        <span>Meeting Time</span>
        <span>Mode</span>
        <span>Disease</span>
        <span>Status</span>
        <span>Action</span>
      </div>

      {/* Appointments List Grid */}
      {filteredAppointments.length === 0 ? (
        <div className="al-empty">
          <CalendarDays size={40} color="#cbd5e1" style={{ marginBottom: 12 }} />
          <p style={{ margin: '0 0 6px 0', fontWeight: 700, color: '#475569', fontSize: 16 }}>No matching appointments found</p>
          <p style={{ margin: 0, fontSize: 13, color: '#94a3b8' }}>Try searching with a different doctor or patient name.</p>
          {hasActiveFilters && (
            <button className="al-reset-btn" style={{ marginTop: 16 }} onClick={resetFilters}>
              Clear Search Filters
            </button>
          )}
        </div>
      ) : (
        <div className="al-cards">
          {filteredAppointments.map(appointment => {
            const statusKey = getEffectiveAppointmentStatus(appointment, nowTime);
            const hasFollowUp = appointment.follow_up_date || (appointment.follow_up_status && appointment.follow_up_status !== 'none');
            return (
              <div key={appointment._id} className="al-card" style={{ flexWrap: 'wrap' }}>
                <div className="al-cell al-cell-doctor" title={doctorName(appointment)}>
                  {doctorName(appointment)}
                </div>
                <div className="al-cell al-cell-patient" title={patientName(appointment)}>
                  {patientName(appointment)}
                </div>
                <div className="al-cell" title={bookedBy(appointment)}>{bookedBy(appointment)}</div>
                <div className="al-cell al-cell-sub">{new Date(appointment.appointment_date).toLocaleDateString()}</div>
                <div className="al-cell al-cell-sub">{appointment.appointment_time}</div>
                {/* Meeting Time Column */}
                <div className="al-cell" title={appointment.status === 'completed' && appointment.meet_time_start ? 'Meeting time details' : 'No meeting recorded'}>
                  {appointment.status === 'completed' && (appointment.meet_time_start || appointment.meet_time_end) ? (
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2, fontSize: 11 }}>
                      {appointment.meet_time_start && (
                        <span style={{ color: '#0d9488', fontWeight: 600 }}>
                          ▶ {new Date(appointment.meet_time_start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      )}
                      {appointment.meet_time_end && (
                        <span style={{ color: '#dc2626', fontWeight: 600 }}>
                          ■ {new Date(appointment.meet_time_end).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })}
                        </span>
                      )}
                      {appointment.meet_time != null && (
                        <span style={{ color: '#7c3aed', fontWeight: 700 }}>{appointment.meet_time} min</span>
                      )}
                    </span>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>—</span>
                  )}
                </div>
                <div className="al-cell al-cell-sub" style={{ textTransform: 'capitalize' }}>{appointment.consult_mode}</div>
                <div className="al-cell" title={appointment.disease}>{appointment.disease}</div>
                <div className="al-cell">
                  <span className={`status-badge status-${statusKey}`}>{statusKey}</span>
                </div>
                <div className="al-cell">
                  <button
                    className="btn-cancel"
                    onClick={() => handleCancel(appointment._id)}
                    disabled={['cancelled', 'completed', 'rejected', 'expired'].includes(statusKey)}
                  >
                    {statusKey === 'cancelled' ? 'Cancelled' : 'Cancel'}
                  </button>
                </div>

                {/* Follow-up Status Box in Admin Panel */}
                {hasFollowUp && (
                  <div style={{
                    width: '100%',
                    background: 'linear-gradient(135deg, #f0fdfa 0%, #e6fffa 100%)',
                    border: '1.5px solid #99f6e4',
                    borderRadius: '12px',
                    padding: '12px 16px',
                    marginTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    fontSize: '12px',
                    boxShadow: '0 2px 8px rgba(13, 148, 136, 0.06)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 800, color: '#0f766e', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                        📅 Follow-up Consultation Details
                      </span>
                      <span style={{
                        padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 800, textTransform: 'uppercase',
                        background: appointment.follow_up_status === 'accepted' ? '#dcfce7' : appointment.follow_up_status === 'requested' ? '#dbeafe' : appointment.follow_up_status === 'rejected' ? '#ffedd5' : appointment.follow_up_status === 'cancelled' || appointment.follow_up_status === 'expired' ? '#fee2e2' : appointment.follow_up_status === 'completed' ? '#ecfdf5' : '#f1f5f9',
                        color: appointment.follow_up_status === 'accepted' ? '#15803d' : appointment.follow_up_status === 'requested' ? '#1d4ed8' : appointment.follow_up_status === 'rejected' ? '#c2410c' : appointment.follow_up_status === 'cancelled' || appointment.follow_up_status === 'expired' ? '#b91c1c' : appointment.follow_up_status === 'completed' ? '#047857' : '#475569',
                        border: `1px solid ${appointment.follow_up_status === 'accepted' ? '#86efac' : appointment.follow_up_status === 'requested' ? '#93c5fd' : appointment.follow_up_status === 'rejected' ? '#fdba74' : appointment.follow_up_status === 'cancelled' || appointment.follow_up_status === 'expired' ? '#fca5a5' : appointment.follow_up_status === 'completed' ? '#6ee7b7' : '#cbd5e1'}`
                      }}>
                        Status: {appointment.follow_up_status || 'none'}
                      </span>
                    </div>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                      gap: '10px',
                      background: '#fff',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #ccfbf1',
                      color: '#334155'
                    }}>
                      <div>
                        <strong style={{ color: '#0f766e', display: 'block', fontSize: '11px', textTransform: 'uppercase', marginBottom: '2px' }}>
                          Doctor Assigned Date
                        </strong>
                        <span style={{ fontWeight: 600 }}>
                          {(appointment.assigned_follow_up_date || appointment.follow_up_date) ? new Date(appointment.assigned_follow_up_date || appointment.follow_up_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set'}
                          {appointment.assigned_follow_up_time && (
                            <span style={{ fontSize: '11px', color: '#64748b' }}> (Till {appointment.assigned_follow_up_time})</span>
                          )}
                        </span>
                      </div>
                      <div>
                        <strong style={{ color: '#0f766e', display: 'block', fontSize: '11px', textTransform: 'uppercase', marginBottom: '2px' }}>
                          Recent Request Meet Date & Time
                        </strong>
                        {(Boolean((appointment.follow_up_status && appointment.follow_up_status !== 'none') || appointment.follow_up_requested_at || (appointment.follow_up_time && appointment.follow_up_date))) ? (
                          <span style={{ fontWeight: 700, color: appointment.follow_up_status === 'accepted' ? '#15803d' : appointment.follow_up_status === 'requested' ? '#1d4ed8' : '#0f172a' }}>
                            📅 {appointment.follow_up_date ? new Date(appointment.follow_up_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'} {appointment.follow_up_time ? `at ${appointment.follow_up_time}` : ''}
                          </span>
                        ) : (
                          <span style={{ fontStyle: 'italic', color: '#64748b' }}>Not yet requested</span>
                        )}
                      </div>
                      <div>
                        <strong style={{ color: '#0f766e', display: 'block', fontSize: '11px', textTransform: 'uppercase', marginBottom: '2px' }}>
                          Mode & Charges
                        </strong>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ textTransform: 'capitalize', color: '#0d9488', fontWeight: 700 }}>{appointment.consult_mode}</span>
                          <span style={{ color: '#16a34a', fontWeight: 700, background: '#dcfce7', padding: '1px 6px', borderRadius: '4px', fontSize: '11px' }}>Free / ₹0</span>
                        </div>
                      </div>
                      <div>
                        <strong style={{ color: '#0f766e', display: 'block', fontSize: '11px', textTransform: 'uppercase', marginBottom: '2px' }}>
                          Booked By Role
                        </strong>
                        <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{appointment.booker_role === 'pharmacist' ? 'Pharmacist' : 'User'}</span>
                      </div>
                    </div>
                    {appointment.follow_up_reason && (
                      <div style={{ background: '#fff', border: '1px solid #99f6e4', borderRadius: '8px', padding: '6px 12px', color: '#0f766e', fontWeight: 600 }}>
                        📝 Patient Request Note: {appointment.follow_up_reason}
                      </div>
                    )}
                    {appointment.follow_up_status === 'rejected' && (appointment.cancel_reason || appointment.follow_up_cancel_reason) && (
                      <div style={{ background: '#fff', border: '1px solid #fed7aa', borderRadius: '8px', padding: '8px 12px', color: '#c2410c', fontWeight: 600 }}>
                        ❌ Rejection Reason: {appointment.cancel_reason || appointment.follow_up_cancel_reason}
                      </div>
                    )}
                    {appointment.follow_up_status === 'cancelled' && appointment.follow_up_cancel_reason && (
                      <div style={{ background: '#fff', border: '1px solid #fca5a5', borderRadius: '8px', padding: '8px 12px', color: '#991b1b', marginTop: '2px', fontWeight: 600 }}>
                        ❌ Cancellation Reason: {appointment.follow_up_cancel_reason}
                      </div>
                    )}
                    {appointment.follow_up_status === 'expired' && appointment.follow_up_expire_reason && (
                      <div style={{ background: '#fff', border: '1px solid #fca5a5', borderRadius: '8px', padding: '8px 12px', color: '#991b1b', marginTop: '2px', fontWeight: 600 }}>
                        ⚠️ Expiration Reason: {appointment.follow_up_expire_reason}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AppointmentsList;
