import React, { useState, useEffect } from 'react';
import {
  Truck, Clock, CheckCircle2, XCircle, Search, X, Phone, Mail, Check, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_BASE_URL from '../config/api';
import './DeliveryPartnersList.css';

const getToken = () => {
  let t = localStorage.getItem('token') || localStorage.getItem('adminToken') || '';
  if (!t) return '';
  t = t.trim();
  if (t.startsWith('Bearer ')) t = t.substring(7).trim();
  return t.replace(/^["']|["']$/g, '').trim();
};

const DeliveryPartnersList = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [actionId, setActionId] = useState(null);

  // Reject Modal
  const [rejectModalPartner, setRejectModalPartner] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchPartners = async (silent = false) => {
    try {
      const token = getToken();
      if (!token) return;
      const res = await fetch(`${API_BASE_URL}/delivery/admin/requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        if (!silent) {
          toast.error('Backend route not available yet — please restart/redeploy backend server.');
        }
        return;
      }
      const data = await res.json();
      if (data.success) {
        setPartners(data.partners || []);
      } else if (!silent) {
        toast.error(data.message || 'Failed to load delivery partners');
      }
    } catch {
      if (!silent) toast.error('Network error fetching delivery partner requests');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
    const timer = setInterval(() => fetchPartners(true), 6000);
    return () => clearInterval(timer);
  }, []);

  const handleApprove = async (partner) => {
    setActionId(partner._id);
    try {
      const res = await fetch(`${API_BASE_URL}/delivery/admin/approve/${partner._id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Delivery partner approved!');
        fetchPartners(true);
      } else {
        toast.error(data.message || 'Approval failed');
      }
    } catch {
      toast.error('Network error approving partner');
    } finally {
      setActionId(null);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectModalPartner) return;
    setActionId(rejectModalPartner._id);
    try {
      const res = await fetch(`${API_BASE_URL}/delivery/admin/reject/${rejectModalPartner._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({ reason: rejectionReason.trim() })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Delivery partner request rejected');
        setRejectModalPartner(null);
        setRejectionReason('');
        fetchPartners(true);
      } else {
        toast.error(data.message || 'Rejection failed');
      }
    } catch {
      toast.error('Network error rejecting partner');
    } finally {
      setActionId(null);
    }
  };

  const counts = {
    pending: partners.filter(p => (p.approval_status || 'approved') === 'pending').length,
    approved: partners.filter(p => (p.approval_status || 'approved') === 'approved').length,
    rejected: partners.filter(p => p.approval_status === 'rejected').length,
    all: partners.length
  };

  const filteredPartners = partners.filter(p => {
    const status = p.approval_status || 'approved';
    const matchesStatus = statusFilter === 'all' ? true : status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const name = `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase();
    const email = (p.email || '').toLowerCase();
    const phone = (p.phone || '').toLowerCase();
    const vehicle = (p.vehicle_number || '').toLowerCase();
    const matchesSearch = !q || name.includes(q) || email.includes(q) || phone.includes(q) || vehicle.includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return <div className="dp-admin-loading">Loading delivery partner requests...</div>;
  }

  return (
    <div className="dp-admin-container">
      <div className="dp-admin-header">
        <div>
          <h2>Delivery Partner Requests &amp; Fleet</h2>
          <p>Review new delivery partner registrations — partners can log in only after Admin approval</p>
        </div>
      </div>

      {/* Summary Filter Cards */}
      <div className="dp-admin-cards">
        <button
          type="button"
          className={`dp-admin-card ${statusFilter === 'pending' ? 'active' : ''}`}
          onClick={() => setStatusFilter('pending')}
        >
          <div className="dp-admin-card-title" style={{ color: '#d97706' }}>Pending Approval</div>
          <div className="dp-admin-card-count" style={{ color: '#d97706' }}>{counts.pending}</div>
        </button>

        <button
          type="button"
          className={`dp-admin-card ${statusFilter === 'approved' ? 'active' : ''}`}
          onClick={() => setStatusFilter('approved')}
        >
          <div className="dp-admin-card-title" style={{ color: '#16a34a' }}>Approved Partners</div>
          <div className="dp-admin-card-count" style={{ color: '#16a34a' }}>{counts.approved}</div>
        </button>

        <button
          type="button"
          className={`dp-admin-card ${statusFilter === 'rejected' ? 'active' : ''}`}
          onClick={() => setStatusFilter('rejected')}
        >
          <div className="dp-admin-card-title" style={{ color: '#dc2626' }}>Rejected</div>
          <div className="dp-admin-card-count" style={{ color: '#dc2626' }}>{counts.rejected}</div>
        </button>

        <button
          type="button"
          className={`dp-admin-card ${statusFilter === 'all' ? 'active' : ''}`}
          onClick={() => setStatusFilter('all')}
        >
          <div className="dp-admin-card-title" style={{ color: '#0f172a' }}>Total Fleet</div>
          <div className="dp-admin-card-count" style={{ color: '#0f172a' }}>{counts.all}</div>
        </button>
      </div>

      {/* Search Bar */}
      <div className="dp-admin-toolbar">
        <div className="dp-admin-search-box">
          <Search size={18} className="dp-admin-search-icon" />
          <input
            type="text"
            placeholder="Search by partner name, email, phone, or vehicle number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="dp-admin-search-input"
          />
          {searchQuery && (
            <button type="button" className="dp-admin-search-clear" onClick={() => setSearchQuery('')}>
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Partners Table */}
      <div className="dp-admin-table-wrap">
        <table className="dp-admin-table">
          <thead>
            <tr>
              <th>Partner</th>
              <th>Contact</th>
              <th>Vehicle Number</th>
              <th>Applied On</th>
              <th>Approval Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPartners.length === 0 ? (
              <tr>
                <td colSpan="6" className="dp-admin-empty">
                  No delivery partners found in this category.
                </td>
              </tr>
            ) : (
              filteredPartners.map((partner) => {
                const status = partner.approval_status || 'approved';
                const busy = actionId === partner._id;
                return (
                  <tr key={partner._id}>
                    <td>
                      <div className="dp-admin-name">{partner.first_name} {partner.last_name}</div>
                      <div className="dp-admin-sub">
                        <Mail size={13} /> {partner.email}
                      </div>
                    </td>
                    <td>
                      <div className="dp-admin-phone">
                        <Phone size={13} /> {partner.phone}
                      </div>
                    </td>
                    <td>
                      <span className="dp-admin-vehicle">
                        <Truck size={13} /> {partner.vehicle_number}
                      </span>
                    </td>
                    <td>
                      <span className="dp-admin-date">
                        {partner.createdAt
                          ? new Date(partner.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                          : '—'}
                      </span>
                    </td>
                    <td>
                      {status === 'pending' && (
                        <span className="dp-status-pill dp-pill-pending">
                          <Clock size={13} /> Pending
                        </span>
                      )}
                      {status === 'approved' && (
                        <span className="dp-status-pill dp-pill-approved">
                          <CheckCircle2 size={13} /> Approved
                        </span>
                      )}
                      {status === 'rejected' && (
                        <div>
                          <span className="dp-status-pill dp-pill-rejected">
                            <XCircle size={13} /> Rejected
                          </span>
                          {partner.rejection_reason && (
                            <div className="dp-reject-reason">{partner.rejection_reason}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="dp-admin-actions">
                        {status !== 'approved' && (
                          <button
                            type="button"
                            className="dp-btn-approve"
                            disabled={busy}
                            onClick={() => handleApprove(partner)}
                          >
                            <Check size={14} /> {busy ? 'Saving...' : 'Approve'}
                          </button>
                        )}
                        {status !== 'rejected' && (
                          <button
                            type="button"
                            className="dp-btn-reject"
                            disabled={busy}
                            onClick={() => {
                              setRejectModalPartner(partner);
                              setRejectionReason('');
                            }}
                          >
                            <X size={14} /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Reject Reason Modal */}
      {rejectModalPartner && (
        <div className="dp-modal-overlay" onClick={() => setRejectModalPartner(null)}>
          <div className="dp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dp-modal-header">
              <div className="dp-modal-title-wrap">
                <AlertCircle size={20} color="#dc2626" />
                <h3>Reject Registration Request</h3>
              </div>
              <button type="button" className="dp-modal-close" onClick={() => setRejectModalPartner(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleConfirmReject}>
              <p className="dp-modal-desc">
                Rejecting <strong>{rejectModalPartner.first_name} {rejectModalPartner.last_name}</strong> ({rejectModalPartner.email}).
                They will not be able to log in as a delivery partner.
              </p>
              <label className="dp-modal-label">Reason (optional)</label>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Invalid vehicle number or incomplete verification..."
                className="dp-modal-textarea"
              />
              <div className="dp-modal-actions">
                <button type="button" className="dp-modal-cancel" onClick={() => setRejectModalPartner(null)}>
                  Cancel
                </button>
                <button type="submit" className="dp-modal-confirm-reject" disabled={actionId === rejectModalPartner._id}>
                  Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryPartnersList;
