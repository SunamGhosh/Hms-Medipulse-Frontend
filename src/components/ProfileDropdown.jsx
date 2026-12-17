import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  Package,
  LayoutDashboard,
  Tag,
  Phone,
  MapPin,
  Sun,
  Moon,
  Gift,
} from 'lucide-react';
import toast from 'react-hot-toast';
import API_BASE_URL from '../config/api';
import './ProfileDropdown.css';

export function getSavedTheme() {
  const saved = localStorage.getItem('medipulseTheme');
  return saved === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', normalized);
  localStorage.setItem('medipulseTheme', normalized);
  window.dispatchEvent(new CustomEvent('medipulse-theme-change', { detail: normalized }));
  return normalized;
}

const ProfileDropdown = ({ onSelectView }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [theme, setTheme] = useState(() => getSavedTheme());
  const [userName, setUserName] = useState(() => localStorage.getItem('userName') || 'User');
  const [userEmail, setUserEmail] = useState(
    () =>
      localStorage.getItem('userEmail') ||
      `${(localStorage.getItem('userName') || 'user').toLowerCase().replace(/\s+/g, '')}@gmail.com`
  );
  const [profileImg, setProfileImg] = useState(() => localStorage.getItem('userProfileImg') || '');
  const [imgFailed, setImgFailed] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 64, right: 16 });
  const dropdownRef = useRef(null);
  const menuRef = useRef(null);
  const navigate = useNavigate();

  const updateMenuPosition = useCallback(() => {
    if (!dropdownRef.current) return;
    const rect = dropdownRef.current.getBoundingClientRect();
    setMenuPos({
      top: Math.round(rect.bottom + 8),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  }, []);

  const firstAlphabet = (userName || 'U').trim().charAt(0).toUpperCase() || 'U';
  const showProfilePhoto = Boolean(profileImg && !imgFailed);

  useEffect(() => {
    applyTheme(theme);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('userToken');
    if (!token) return;
    fetch(`${API_BASE_URL}/user/profile`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.user) {
          const fullName = `${data.user.first_name || ''} ${data.user.last_name || ''}`.trim() || data.user.first_name || 'User';
          const emailVal = data.user.email || '';
          const imgVal = data.user.profile_img || '';
          setUserName(fullName);
          if (emailVal) {
            setUserEmail(emailVal);
            localStorage.setItem('userEmail', emailVal);
          }
          setProfileImg(imgVal);
          setImgFailed(false);
          localStorage.setItem('userProfileImg', imgVal);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const syncTheme = (e) => {
      if (e.detail) setTheme(e.detail);
    };
    const syncProfile = (e) => {
      const updated = e.detail;
      if (!updated) return;
      const fullName = `${updated.first_name || ''} ${updated.last_name || ''}`.trim();
      if (fullName) setUserName(fullName);
      if (updated.email) setUserEmail(updated.email);
      if (updated.profile_img !== undefined) {
        setProfileImg(updated.profile_img || '');
        setImgFailed(false);
        localStorage.setItem('userProfileImg', updated.profile_img || '');
      }
    };
    window.addEventListener('medipulse-theme-change', syncTheme);
    window.addEventListener('user-profile-updated', syncProfile);
    return () => {
      window.removeEventListener('medipulse-theme-change', syncTheme);
      window.removeEventListener('user-profile-updated', syncProfile);
    };
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    setTheme(next);
    toast.success(`${next === 'dark' ? 'Dark' : 'Light'} mode enabled`);
  };

  const handleLogout = () => {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userProfileImg');
    setIsOpen(false);
    toast.success('Logged out successfully');
    navigate('/');
  };

  useEffect(() => {
    if (!isOpen) return;
    updateMenuPosition();
    const handleClickOutside = (event) => {
      const clickedInsideButton = dropdownRef.current && dropdownRef.current.contains(event.target);
      const clickedInsideMenu = menuRef.current && menuRef.current.contains(event.target);
      if (!clickedInsideButton && !clickedInsideMenu) {
        setIsOpen(false);
      }
    };
    const handleReposition = () => updateMenuPosition();
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen, updateMenuPosition]);

  return (
    <div className="profile-dropdown-container" ref={dropdownRef}>
      <button
        type="button"
        className={`profile-avatar-btn ${showProfilePhoto ? 'has-photo' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title={userName}
      >
        {showProfilePhoto ? (
          <img
            src={profileImg}
            alt={userName}
            className="profile-avatar-img"
            onError={() => setImgFailed(true)}
          />
        ) : (
          firstAlphabet
        )}
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            className="profile-dropdown-menu profile-dropdown-portal"
            style={{
              position: 'fixed',
              top: `${menuPos.top}px`,
              right: `${menuPos.right}px`,
              zIndex: 99999,
            }}
          >
            <div className="profile-dropdown-header">
              <div className={`profile-avatar-lg ${showProfilePhoto ? 'has-photo' : ''}`}>
                {showProfilePhoto ? (
                  <img
                    src={profileImg}
                    alt={userName}
                    className="profile-avatar-img"
                    onError={() => setImgFailed(true)}
                  />
                ) : (
                  firstAlphabet
                )}
              </div>
              <div className="profile-info">
                <span className="profile-name">{userName}</span>
                <span className="profile-email">{userEmail}</span>
              </div>
            </div>

            <div className="profile-dropdown-divider" />

            {onSelectView ? (
              <button
                type="button"
                className="profile-dropdown-item"
                onClick={() => {
                  onSelectView('dashboard');
                  setIsOpen(false);
                }}
              >
                <LayoutDashboard size={18} /> Dashboard
              </button>
            ) : (
              <Link
                to="/user/dashboard"
                className="profile-dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <LayoutDashboard size={18} /> Dashboard
              </Link>
            )}

            <Link
              to="/my-orders"
              className="profile-dropdown-item"
              onClick={() => setIsOpen(false)}
            >
              <Package size={18} /> My Orders
            </Link>
            <Link
              to="/coupons"
              className="profile-dropdown-item"
              onClick={() => setIsOpen(false)}
            >
              <Tag size={18} /> Coupons
            </Link>
            <Link
              to="/addresses"
              className="profile-dropdown-item"
              onClick={() => setIsOpen(false)}
            >
              <MapPin size={18} /> Address
            </Link>
            <Link
              to="/contact"
              className="profile-dropdown-item"
              onClick={() => setIsOpen(false)}
            >
              <Phone size={18} /> Contact Us
            </Link>
            <Link
              to="/refer"
              className="profile-dropdown-item"
              onClick={() => setIsOpen(false)}
            >
              <Gift size={18} /> Refer Friend
            </Link>

            <button
              type="button"
              className="profile-dropdown-item profile-theme-item"
              onClick={handleToggleTheme}
            >
              <span className="profile-theme-left">
                {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />} Theme
              </span>
              <span className={`profile-theme-pill ${theme}`}>
                {theme === 'dark' ? 'Dark' : 'Light'}
              </span>
            </button>

            <div className="profile-dropdown-divider" />

            {onSelectView ? (
              <button
                type="button"
                className="profile-dropdown-item"
                onClick={() => {
                  onSelectView('profile');
                  setIsOpen(false);
                }}
              >
                <User size={18} /> Edit Profile
              </button>
            ) : (
              <Link
                to="/user/dashboard"
                state={{ view: 'profile' }}
                className="profile-dropdown-item"
                onClick={() => setIsOpen(false)}
              >
                <User size={18} /> Edit Profile
              </Link>
            )}

            <button
              type="button"
              className="profile-dropdown-item profile-logout-item"
              onClick={handleLogout}
            >
              <LogOut size={18} /> Log out
            </button>
          </div>,
          document.body
        )}
    </div>
  );
};

export default ProfileDropdown;
