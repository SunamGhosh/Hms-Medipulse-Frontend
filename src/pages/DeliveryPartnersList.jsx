import React, { useState, useEffect } from 'react';
import {
  Truck, Clock, CheckCircle2, XCircle, Search, X, Phone, Mail, Check, AlertCircle, CreditCard, GraduationCap, Eye, User, MapPin, Calendar, ShieldCheck, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_BASE_URL from '../config/api';
import './DeliveryPartnersList.css';

const REJECTION_REASONS = [
  'Invalid or unclear Aadhaar card',
  'Applicant is under 18 years of age',
  'Minimum 12th Pass qualification not met',
  'Missing or invalid Driving Licence',
  'Unclear or invalid Profile Photo (DP)',
  'Incomplete address or contact details',
  'Duplicate or mismatched identity details',
  'Vehicle details could not be verified',
  'Other',
];

const getToken = () => {
  let t = localStorage.getItem('token') || localStorage.getItem('adminToken') || '';
  if (!t) return '';
  t = t.trim();
  if (t.startsWith('Bearer ')) t = t.substring(7).trim();
  return t.replace(/^["']|["']$/g, '').trim();
};

const formatDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const calcAge = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

const formatAadhaar = (num) => {
  if (!num) return 'Not provided';
  const clean = String(num).replace(/\D/g, '');
  if (clean.length === 12) {
    return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
  }
  return num;
};

const DeliveryPartnersList = () => {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [actionId, setActionId] = useState(null);

  // View Details Modal, Reject Modal & Doc Preview Modal
  const [viewModalPartner, setViewModalPartner] = useState(null);
  const [rejectModalPartner, setRejectModalPartner] = useState(null);
  const [rejectionOption, setRejectionOption] = useState(REJECTION_REASONS[0]);
  const [customRejectNote, setCustomRejectNote] = useState('');
  const [previewDoc, setPreviewDoc] = useState(null); // { title, url }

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
        if (viewModalPartner?._id === partner._id && data.partner) {
          setViewModalPartner(data.partner);
        }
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
    const finalReason =
      rejectionOption === 'Other'
        ? customRejectNote.trim() || 'Rejected by Admin'
        : rejectionOption;
    if (!finalReason) {
      toast.error('Please select a rejection reason');
      return;
    }
    setActionId(rejectModalPartner._id);
    try {
      const res = await fetch(`${API_BASE_URL}/delivery/admin/reject/${rejectModalPartner._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({ reason: finalReason })
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message || 'Delivery partner request rejected');
        if (viewModalPartner?._id === rejectModalPartner._id) {
          setViewModalPartner(data.partner || null);
        }
        setRejectModalPartner(null);
        setRejectionOption(REJECTION_REASONS[0]);
        setCustomRejectNote('');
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
              <th>Contact &amp; Address</th>
              <th>KYC, 18+ &amp; Education</th>
              <th>Vehicle &amp; Licence</th>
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
                      <div className="dp-partner-cell">
                        <div className="dp-admin-dp-thumb">
                          {partner.profile_img ? (
                            <img src={partner.profile_img} alt={partner.first_name} />
                          ) : (
                            <User size={15} />
                          )}
                        </div>
                        <div>
                          <div className="dp-admin-name">{partner.first_name} {partner.last_name}</div>
                          <div className="dp-admin-sub">
                            <Mail size={12} /> {partner.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="dp-admin-phone">
                        <Phone size={13} /> {partner.phone}
                      </div>
                      {partner.address && (
                        <div className="dp-admin-addr">{partner.address}</div>
                      )}
                    </td>
                    <td>
                      <div className="dp-kyc-stack">
                        {partner.aadhar_number ? (
                          <span className="dp-kyc-chip">
                            <CreditCard size={12} /> Aadhaar: ****{partner.aadhar_number.slice(-4)}
                          </span>
                        ) : null}
                        {partner.education && (
                          <span className="dp-kyc-chip edu">
                            <GraduationCap size={12} /> {partner.education}
                          </span>
                        )}
                        <span className="dp-kyc-chip age">
                          {partner.is_18_plus !== false ? '18+ Verified' : 'Under 18'}
                        </span>
                        <div className="dp-doc-links">
                          {partner.aadhar_card_img && (
                            <button
                              type="button"
                              className="dp-doc-view-btn"
                              onClick={() => setPreviewDoc({ title: 'Aadhaar Card', url: partner.aadhar_card_img })}
                            >
                              <Eye size={12} /> Aadhaar
                            </button>
                          )}
                          {partner.profile_img && (
                            <button
                              type="button"
                              className="dp-doc-view-btn"
                              onClick={() => setPreviewDoc({ title: 'Profile DP', url: partner.profile_img })}
                            >
                              <Eye size={12} /> DP
                            </button>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="dp-admin-vehicle">
                        <Truck size={13} /> {partner.has_vehicle === false ? 'No Vehicle (On Foot)' : (partner.vehicle_number || 'Yes')}
                      </span>
                      {partner.driving_license_number && (
                        <div className="dp-license-sub">
                          DL: {partner.driving_license_number}
                          {partner.driving_license_img && (
                            <button
                              type="button"
                              className="dp-doc-view-btn inline"
                              onClick={() => setPreviewDoc({ title: 'Driving Licence', url: partner.driving_license_img })}
                            >
                              <Eye size={11} /> View
                            </button>
                          )}
                        </div>
                      )}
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
                        <button
                          type="button"
                          className="dp-btn-view"
                          onClick={() => setViewModalPartner(partner)}
                        >
                          <Eye size={14} /> View
                        </button>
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
                              setRejectionOption(REJECTION_REASONS[0]);
                              setCustomRejectNote('');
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

      {/* Partner Full Inspection Modal */}
      {viewModalPartner && (() => {
        const p = viewModalPartner;
        const pStatus = p.approval_status || 'approved';
        const age = calcAge(p.dob);
        const busy = actionId === p._id;
        return (
          <div className="dp-modal-overlay" onClick={() => setViewModalPartner(null)}>
            <div className="dp-modal-card dp-view-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="dp-view-modal-header">
                <div className="dp-view-partner-identity">
                  <div className="dp-view-avatar">
                    {p.profile_img ? (
                      <img src={p.profile_img} alt={`${p.first_name} ${p.last_name}`} />
                    ) : (
                      <User size={24} />
                    )}
                  </div>
                  <div>
                    <div className="dp-view-name-row">
                      <h3>{p.first_name} {p.last_name}</h3>
                      {pStatus === 'pending' && (
                        <span className="dp-status-pill dp-pill-pending"><Clock size={12} /> Pending</span>
                      )}
                      {pStatus === 'approved' && (
                        <span className="dp-status-pill dp-pill-approved"><CheckCircle2 size={12} /> Approved</span>
                      )}
                      {pStatus === 'rejected' && (
                        <span className="dp-status-pill dp-pill-rejected"><XCircle size={12} /> Rejected</span>
                      )}
                    </div>
                    <div className="dp-view-subline">
                      <span><Mail size={13} /> {p.email}</span>
                      <span>•</span>
                      <span>Applied: {formatDate(p.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <button type="button" className="dp-modal-close" onClick={() => setViewModalPartner(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="dp-view-body">
                {pStatus === 'rejected' && p.rejection_reason && (
                  <div className="dp-view-reject-banner">
                    <AlertCircle size={16} />
                    <span><strong>Rejection Reason:</strong> {p.rejection_reason}</span>
                  </div>
                )}

                <div className="dp-view-info-grid">
                  {/* Personal & 18+ Section */}
                  <div className="dp-view-section">
                    <h4><User size={14} /> Personal &amp; Age Details</h4>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><Phone size={13} /> Phone</span>
                      <span className="dp-view-val">{p.phone || '—'}</span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><MapPin size={13} /> Address</span>
                      <span className="dp-view-val">{p.address || '—'}</span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><Calendar size={13} /> Date of Birth</span>
                      <span className="dp-view-val">
                        {formatDate(p.dob)} {age !== null ? `(${age} yrs)` : ''}
                      </span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><ShieldCheck size={13} /> 18+ Declaration</span>
                      <span className="dp-view-val">
                        <span className={`dp-kyc-chip ${p.is_18_plus !== false ? 'age' : ''}`}>
                          {p.is_18_plus !== false ? '18+ Verified' : 'Under 18'}
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* KYC, Education & Vehicle Section */}
                  <div className="dp-view-section">
                    <h4><FileText size={14} /> KYC, Education &amp; Vehicle</h4>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><CreditCard size={13} /> Aadhaar Number</span>
                      <span className="dp-view-val dp-mono">{formatAadhaar(p.aadhar_number)}</span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><GraduationCap size={13} /> Education</span>
                      <span className="dp-view-val">{p.education || '—'}</span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><Truck size={13} /> Vehicle</span>
                      <span className="dp-view-val">
                        {p.has_vehicle === false
                          ? 'No Vehicle (On Foot / Cycle)'
                          : `Yes${p.vehicle_number ? ` — ${p.vehicle_number}` : ''}`}
                      </span>
                    </div>
                    <div className="dp-view-row">
                      <span className="dp-view-key"><CreditCard size={13} /> Driving Licence</span>
                      <span className="dp-view-val dp-mono">
                        {p.driving_license_number || (p.has_vehicle === false ? 'Not required' : 'Not provided')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Document & Photo Previews */}
                <div className="dp-view-docs-section">
                  <div className="dp-view-docs-head">
                    <h4>Uploaded Verification Photos &amp; DP</h4>
                    <span className="dp-dp-status-tag">
                      {p.dp_activated ? 'DP Active on Dashboard' : 'DP activates after Approval'}
                    </span>
                  </div>
                  <div className="dp-view-docs-grid">
                    <div className="dp-view-doc-card">
                      <div className="dp-view-doc-label">Profile Photo (DP)</div>
                      {p.profile_img ? (
                        <button
                          type="button"
                          className="dp-view-doc-thumb-btn"
                          onClick={() => setPreviewDoc({ title: 'Profile Photo (DP)', url: p.profile_img })}
                        >
                          <img src={p.profile_img} alt="Profile DP" />
                          <span className="dp-view-zoom-hint"><Eye size={12} /> Click to enlarge</span>
                        </button>
                      ) : (
                        <div className="dp-view-doc-missing">No DP uploaded</div>
                      )}
                    </div>

                    <div className="dp-view-doc-card">
                      <div className="dp-view-doc-label">Aadhaar Card Photo</div>
                      {p.aadhar_card_img ? (
                        <button
                          type="button"
                          className="dp-view-doc-thumb-btn"
                          onClick={() => setPreviewDoc({ title: `Aadhaar Card (${formatAadhaar(p.aadhar_number)})`, url: p.aadhar_card_img })}
                        >
                          <img src={p.aadhar_card_img} alt="Aadhaar Card" />
                          <span className="dp-view-zoom-hint"><Eye size={12} /> Click to enlarge</span>
                        </button>
                      ) : (
                        <div className="dp-view-doc-missing">No Aadhaar image uploaded</div>
                      )}
                    </div>

                    <div className="dp-view-doc-card">
                      <div className="dp-view-doc-label">Driving Licence Photo</div>
                      {p.driving_license_img ? (
                        <button
                          type="button"
                          className="dp-view-doc-thumb-btn"
                          onClick={() => setPreviewDoc({ title: `Driving Licence (${p.driving_license_number || ''})`, url: p.driving_license_img })}
                        >
                          <img src={p.driving_license_img} alt="Driving Licence" />
                          <span className="dp-view-zoom-hint"><Eye size={12} /> Click to enlarge</span>
                        </button>
                      ) : (
                        <div className="dp-view-doc-missing">
                          {p.has_vehicle === false ? 'Not applicable (On Foot)' : 'No licence photo uploaded'}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="dp-view-modal-footer">
                <button type="button" className="dp-modal-cancel" onClick={() => setViewModalPartner(null)}>
                  Close
                </button>
                <div className="dp-view-footer-right">
                  {pStatus !== 'rejected' && (
                    <button
                      type="button"
                      className="dp-btn-reject"
                      disabled={busy}
                      onClick={() => {
                        setViewModalPartner(null);
                        setRejectModalPartner(p);
                        setRejectionOption(REJECTION_REASONS[0]);
                        setCustomRejectNote('');
                      }}
                    >
                      <X size={14} /> Reject Partner
                    </button>
                  )}
                  {pStatus !== 'approved' && (
                    <button
                      type="button"
                      className="dp-btn-approve"
                      disabled={busy}
                      onClick={() => handleApprove(p)}
                    >
                      <Check size={14} /> {busy ? 'Approving...' : 'Approve Partner'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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
              <label className="dp-modal-label">Rejection Reason (Emailed to Applicant)</label>
              <select
                value={rejectionOption}
                onChange={(e) => setRejectionOption(e.target.value)}
                className="dp-modal-select"
                required
              >
                {REJECTION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <div className="dp-modal-hint">
                An email explaining the selected reason and next steps will automatically be sent to <strong>{rejectModalPartner.email}</strong>.
              </div>

              {rejectionOption === 'Other' && (
                <textarea
                  rows={3}
                  value={customRejectNote}
                  onChange={(e) => setCustomRejectNote(e.target.value)}
                  placeholder="Enter specific rejection reason..."
                  className="dp-modal-textarea"
                  style={{ marginTop: 10 }}
                  required
                />
              )}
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
      {/* Document Image Preview Modal */}
      {previewDoc && (
        <div className="dp-modal-overlay" onClick={() => setPreviewDoc(null)}>
          <div className="dp-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="dp-modal-header">
              <div className="dp-modal-title-wrap">
                <h3>{previewDoc.title}</h3>
              </div>
              <button type="button" className="dp-modal-close" onClick={() => setPreviewDoc(null)}>
                <X size={18} />
              </button>
            </div>
            <img src={previewDoc.url} alt={previewDoc.title} className="dp-doc-preview-img" />
          </div>
        </div>
      )}
    </div>
  );
};

export default DeliveryPartnersList;
