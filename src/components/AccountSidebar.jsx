import React from 'react';
import { Link } from 'react-router-dom';
import { User, MapPin, Package, Tag, Gift } from 'lucide-react';

const AccountSidebar = ({ activeItem = 'orders' }) => {
  return (
    <aside className="mo-left-sidebar">
      <div className="mo-sidebar-title">Account</div>
      <ul className="mo-sidebar-menu">
        <li>
          <Link
            to="/user/dashboard"
            state={{ view: 'profile' }}
            className={`mo-sidebar-link ${activeItem === 'profile' ? 'active' : ''}`}
          >
            <User size={16} /> Profile
          </Link>
        </li>
        <li>
          <Link
            to="/addresses"
            className={`mo-sidebar-link ${activeItem === 'addresses' ? 'active' : ''}`}
          >
            <MapPin size={16} /> Addresses
          </Link>
        </li>
        <li>
          <Link
            to="/my-orders"
            className={`mo-sidebar-link ${activeItem === 'orders' ? 'active' : ''}`}
          >
            <Package size={16} /> My Orders
          </Link>
        </li>
        <li>
          <Link
            to="/coupons"
            className={`mo-sidebar-link ${activeItem === 'coupons' ? 'active' : ''}`}
          >
            <Tag size={16} /> Coupons
          </Link>
        </li>
        <li>
          <Link
            to="/refer"
            className={`mo-sidebar-link ${activeItem === 'refer' ? 'active' : ''}`}
          >
            <Gift size={16} /> Refer Friend
          </Link>
        </li>
        <li>
          <span className="mo-sidebar-link" style={{ color: '#ec4899' }}>
            ⭐ Medipulse Club
          </span>
        </li>
      </ul>
    </aside>
  );
};

export default AccountSidebar;
