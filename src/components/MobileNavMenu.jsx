import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  Home as HomeIcon,
  Info,
  Stethoscope,
  Pill,
  Phone,
  LayoutDashboard,
  ShoppingCart,
  LogIn,
  UserPlus,
} from 'lucide-react';
import './MobileNavMenu.css';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/about', label: 'About', icon: Info },
  { to: '/doctors', label: 'Doctor', icon: Stethoscope },
  { to: '/pharmacy', label: 'Pharmacy', icon: Pill },
  { to: '/contact', label: 'Contact', icon: Phone },
];

const MobileNavMenu = ({ onOpenLogin, onOpenSignup }) => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isLoggedIn = Boolean(localStorage.getItem('userToken'));

  useEffect(() => {
    setIsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen]);

  const handleLoginClick = () => {
    setIsOpen(false);
    if (onOpenLogin) {
      onOpenLogin();
    } else {
      navigate('/login');
    }
  };

  const handleSignupClick = () => {
    setIsOpen(false);
    if (onOpenSignup) {
      onOpenSignup();
    } else {
      navigate('/login');
    }
  };

  return (
    <>
      <button
        type="button"
        className="mobile-nav-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={isOpen}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {isOpen && (
        <div
          className="mobile-nav-backdrop"
          onClick={() => setIsOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <div className="mobile-nav-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-nav-header">
              <span className="mobile-nav-title">Menu</span>
              <button
                type="button"
                className="mobile-nav-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-nav-links">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
                const isActive = location.pathname === to;
                return (
                  <Link
                    key={to}
                    to={to}
                    className={`mobile-nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => setIsOpen(false)}
                  >
                    <Icon size={17} />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mobile-nav-footer">
              {isLoggedIn ? (
                <>
                  <Link
                    to="/user/dashboard"
                    className="mobile-nav-cta primary"
                    onClick={() => setIsOpen(false)}
                  >
                    <LayoutDashboard size={16} />
                    <span>Dashboard</span>
                  </Link>
                  <Link
                    to="/cart"
                    className="mobile-nav-cta outline"
                    onClick={() => setIsOpen(false)}
                  >
                    <ShoppingCart size={16} />
                    <span>My Cart</span>
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="mobile-nav-cta outline"
                    onClick={handleSignupClick}
                  >
                    <UserPlus size={16} />
                    <span>Signup</span>
                  </button>
                  <button
                    type="button"
                    className="mobile-nav-cta primary"
                    onClick={handleLoginClick}
                  >
                    <LogIn size={16} />
                    <span>Login</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MobileNavMenu;
