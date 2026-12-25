import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Plus, Edit3, Trash2, CheckCircle2, Loader2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { confirmAction } from './ConfirmModal';
import API_BASE_URL from '../config/api';

/**
 * Reusable Saved Addresses manager (fetch, add new, edit, set default, delete)
 * powered by /user/addresses backend endpoints.
 */
const AddressBookSection = ({ token, onAddressesChanged, compact = false }) => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
  const [saving, setSaving] = useState(false);

  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateVal, setStateVal] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [isDefault, setIsDefault] = useState(false);

  const authToken = token || localStorage.getItem('userToken');

  const fetchAddresses = useCallback(async () => {
    if (!authToken) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/user/addresses`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAddresses(data.addresses || []);
        if (onAddressesChanged) onAddressesChanged(data.addresses || []);
      }
    } catch {
      /* silent */
    } finally {
      setLoading(false);
    }
  }, [authToken, onAddressesChanged]);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  const openAddModal = () => {
    setEditingAddr(null);
    setStreet('');
    setCity('');
    setStateVal('');
    setZipCode('');
    setIsDefault(addresses.length === 0);
    setShowModal(true);
  };

  const openEditModal = (addr) => {
    setEditingAddr(addr);
    setStreet(addr.street || '');
    setCity(addr.city || '');
    setStateVal(addr.state || '');
    setZipCode(addr.zip_code || addr.pincode || '');
    setIsDefault(Boolean(addr.is_default));
    setShowModal(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!street.trim() || !city.trim() || !stateVal.trim() || !zipCode.trim()) {
      toast.error('Please fill all address fields.');
      return;
    }

    setSaving(true);
    try {
      const url = editingAddr
        ? `${API_BASE_URL}/user/addresses/${editingAddr._id}`
        : `${API_BASE_URL}/user/addresses`;
      const method = editingAddr ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          street: street.trim(),
          city: city.trim(),
          state: stateVal.trim(),
          zip_code: zipCode.trim(),
          is_default: isDefault,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(editingAddr ? 'Address updated successfully!' : 'New address added!');
        setAddresses(data.addresses || []);
        if (onAddressesChanged) onAddressesChanged(data.addresses || []);
        setShowModal(false);
      } else {
        toast.error(data.message || 'Failed to save address.');
      }
    } catch {
      toast.error('Network error while saving address.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addr) => {
    try {
      const res = await fetch(`${API_BASE_URL}/user/addresses/${addr._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ is_default: true }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Default address updated!');
        setAddresses(data.addresses || []);
        if (onAddressesChanged) onAddressesChanged(data.addresses || []);
      } else {
        toast.error(data.message || 'Failed to update default address.');
      }
    } catch {
      toast.error('Network error while updating address.');
    }
  };

  const handleDelete = async (addressId) => {
    const confirmed = await confirmAction({
      title: 'Remove Address',
      message: 'Remove this saved address?',
      confirmText: 'Remove',
      cancelText: 'Cancel',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(`${API_BASE_URL}/user/addresses/${addressId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success('Address deleted.');
        setAddresses(data.addresses || []);
        if (onAddressesChanged) onAddressesChanged(data.addresses || []);
      } else {
        toast.error(data.message || 'Failed to delete address.');
      }
    } catch {
      toast.error('Network error while deleting address.');
    }
  };

  return (
    <div className={`mo-addr-section ${compact ? 'compact' : ''}`}>
      <div className="mo-addr-header-row">
        <div>
          <h2 className="mo-addr-title">Saved Addresses</h2>
          <p className="mo-addr-sub">
            {addresses.length > 0
              ? `${addresses.length} saved delivery address${addresses.length > 1 ? 'es' : ''}`
              : 'Manage your delivery addresses'}
          </p>
        </div>
        <button type="button" className="mo-addr-add-btn" onClick={openAddModal}>
          <Plus size={15} /> Add New Address
        </button>
      </div>

      {loading ? (
        <div className="mo-addr-empty">
          <Loader2 size={28} className="mo-addr-spin" />
          <p>Loading saved addresses…</p>
        </div>
      ) : addresses.length === 0 ? (
        <div className="mo-addr-empty">
          <MapPin size={44} color="#cbd5e1" />
          <h3>No saved addresses yet</h3>
          <p>Add your home or work address for faster medicine deliveries.</p>
          <button type="button" className="mo-addr-add-btn" onClick={openAddModal}>
            <Plus size={15} /> Add New Address
          </button>
        </div>
      ) : (
        <div className="mo-addr-grid">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`mo-addr-card ${addr.is_default ? 'default' : ''}`}
            >
              <div className="mo-addr-card-top">
                <div className="mo-addr-pin-badge">
                  <MapPin size={15} />
                  <span>{addr.city || 'Address'}</span>
                </div>
                {addr.is_default && (
                  <span className="mo-addr-default-pill">
                    <CheckCircle2 size={12} /> Default
                  </span>
                )}
              </div>

              <p className="mo-addr-line-main">{addr.street}</p>
              <p className="mo-addr-line-sub">
                {addr.city}, {addr.state} — <strong>{addr.zip_code}</strong>
              </p>

              <div className="mo-addr-card-actions">
                {!addr.is_default && (
                  <button
                    type="button"
                    className="mo-addr-btn-secondary"
                    onClick={() => handleSetDefault(addr)}
                  >
                    Set Default
                  </button>
                )}
                <button
                  type="button"
                  className="mo-addr-btn-secondary"
                  onClick={() => openEditModal(addr)}
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  className="mo-addr-btn-danger"
                  onClick={() => handleDelete(addr._id)}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Address Modal */}
      {showModal && (
        <div className="mo-addr-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="mo-addr-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="mo-addr-modal-header">
              <h3>{editingAddr ? 'Edit Address' : 'Add New Address'}</h3>
              <button
                type="button"
                className="mo-addr-modal-close"
                onClick={() => setShowModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form className="mo-addr-form" onSubmit={handleSaveAddress}>
              <div className="mo-addr-field">
                <label>Street Address *</label>
                <input
                  type="text"
                  placeholder="House No, Building, Street Area"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  required
                />
              </div>
              <div className="mo-addr-field-row">
                <div className="mo-addr-field">
                  <label>City *</label>
                  <input
                    type="text"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>
                <div className="mo-addr-field">
                  <label>State *</label>
                  <input
                    type="text"
                    placeholder="State"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mo-addr-field">
                <label>Pincode / ZIP Code *</label>
                <input
                  type="text"
                  placeholder="e.g. 831001"
                  value={zipCode}
                  onChange={(e) => setZipCode(e.target.value)}
                  required
                />
              </div>
              <label className="mo-addr-checkbox">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  disabled={!editingAddr && addresses.length === 0}
                />
                <span>Make this my default delivery address</span>
              </label>

              <div className="mo-addr-modal-actions">
                <button
                  type="button"
                  className="mo-addr-btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="mo-addr-add-btn" disabled={saving}>
                  {saving ? 'Saving...' : editingAddr ? 'Update Address' : 'Save Address'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddressBookSection;
