import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ProfileDropdown from '../components/ProfileDropdown';
import AccountSidebar from '../components/AccountSidebar';
import AddressBookSection from '../components/AddressBookSection';
import './MyOrders.css';

const SavedAddresses = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('userToken');

  useEffect(() => {
    if (!token) {
      navigate('/login');
    }
  }, [navigate, token]);

  return (
    <div className="mo-page">
      <nav className="mo-navbar">
        <button className="mo-nav-back" onClick={() => navigate('/my-orders')}>
          <ArrowLeft size={18} /> Saved Addresses
        </button>
        <span className="mo-nav-count">Account Addresses</span>
        <ProfileDropdown />
      </nav>

      <div className="mo-layout-wrapper">
        <AccountSidebar activeItem="addresses" />
        <div className="mo-right-content">
          <AddressBookSection token={token} />
        </div>
      </div>
    </div>
  );
};

export default SavedAddresses;
