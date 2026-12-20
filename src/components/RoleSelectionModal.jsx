import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, Eye, EyeOff, ArrowRight, UserPlus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { performAutoRoleLogin } from '../utils/authLogin';
import SignupModal from './SignupModal';
import './RoleSelectionModal.css';

const RoleSelectionModal = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSignupOpen, setIsSignupOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) {
      setIsSignupOpen(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  if (isSignupOpen) {
    return (
      <SignupModal
        isOpen={true}
        onClose={() => {
          setIsSignupOpen(false);
          onClose();
        }}
      />
    );
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoading(true);
    try {
      const result = await performAutoRoleLogin({ email, password });
      if (result.ok) {
        navigate(result.redirectTo);
        onClose();
      } else {
        toast.error(result.message);
      }
    } catch {
      toast.error('Connection error. Is the backend server running?');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose} aria-label="Close login modal">
          <X size={20} />
        </button>

        <div className="modal-header">
          <div className="modal-logo-wrapper">
            <img src="/img/logo.jpeg" alt="MediPulse Logo" style={{ width: '32px', height: '32px', borderRadius: '8px', objectFit: 'contain' }} />
          </div>
          <h2 className="modal-title">Welcome to MediPulse</h2>
          <p className="modal-subtitle">Sign in to continue to your dashboard</p>
        </div>

        <form onSubmit={handleLoginSubmit} className="modal-login-form">
          <div className="form-group">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              required
              autoComplete="email"
            />
            <Mail className="input-icon" size={20} />
          </div>

          <div className="form-group">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              required
              autoComplete="current-password"
              style={{ paddingRight: '44px' }}
            />
            <Lock className="input-icon" size={20} />
            <button
              type="button"
              className="modal-eye-btn"
              onClick={() => setShowPassword(v => !v)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <div className="forgot-password-modal">
            <button
              type="button"
              onClick={() => {
                navigate('/login', { state: { forgotPassword: true } });
                onClose();
              }}
              style={{ background: 'none', border: 'none', padding: 0, font: 'inherit', cursor: 'pointer', color: '#14b8a6', fontWeight: 500 }}
            >
              Forgot password?
            </button>
          </div>

          <button type="submit" className="login-button" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign In'}
            {!isLoading && <ArrowRight size={18} />}
          </button>

          <div className="modal-signup-divider">
            <span>New to MediPulse?</span>
          </div>

          <button
            type="button"
            className="modal-signup-button"
            onClick={() => setIsSignupOpen(true)}
          >
            <UserPlus size={17} />
            <span>Sign Up</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default RoleSelectionModal;
