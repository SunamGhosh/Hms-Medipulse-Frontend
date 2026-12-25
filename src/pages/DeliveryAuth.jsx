import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Mail,
  Lock,
  Truck,
  ArrowRight,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  Zap,
  Clock,
  AlertCircle,
} from 'lucide-react';
import Header from '../components/Header';
import API_BASE_URL from '../config/api';
import './DeliveryAuth.css';

const DeliveryAuth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState(location.state?.registeredEmail || '');
  const [password, setPassword] = useState('');
  const [authNotice, setAuthNotice] = useState(() =>
    location.state?.pendingNotice
      ? { type: 'pending', text: location.state.pendingNotice }
      : null
  );

  useEffect(() => {
    if (location.state?.pendingNotice) {
      setAuthNotice({ type: 'pending', text: location.state.pendingNotice });
    }
    if (location.state?.registeredEmail) {
      setEmail(location.state.registeredEmail);
    }
  }, [location.state]);

  const handleFillDemo = () => {
    setAuthNotice(null);
    setEmail('driver1@medipulse.com');
    setPassword('password123');
    toast.success('Driver credentials loaded!');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAuthNotice(null);

    try {
      const response = await fetch(`${API_BASE_URL}/delivery/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (data.success && data.token) {
        toast.success(data.message || 'Login successful!');
        localStorage.setItem('deliveryToken', data.token);
        localStorage.setItem('deliveryBoy', JSON.stringify(data.deliveryBoy));
        setTimeout(() => navigate('/delivery-dashboard'), 700);
      } else {
        const msg = data.message || 'Authentication failed';
        toast.error(msg);
        setAuthNotice({
          type: data.approval_status === 'pending' ? 'pending' : 'error',
          text: msg,
        });
      }
    } catch {
      toast.error('Network error. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="delivery-auth-container">
      <Header />
      <Toaster position="top-center" containerStyle={{ top: 92 }} />

      <div className="delivery-bg-shape delivery-shape-1" />
      <div className="delivery-bg-shape delivery-shape-2" />
      <div className="delivery-bg-shape delivery-shape-3" />

      <div className="delivery-auth-card">
        <div className="delivery-back-row">
          <Link to="/" className="delivery-back-pill">
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>
          <span className="delivery-tag">
            <Zap size={13} color="#0d9488" /> Fleet Partner
          </span>
        </div>

        <div className="delivery-header">
          <div className="delivery-logo-squircle">
            <Truck size={30} strokeWidth={2.2} />
          </div>
          <h2>Delivery Partner</h2>
          <p>Sign in to access your assigned orders, routes &amp; OTPs</p>
        </div>

        {/* Mode Switcher Tabs: Register jumps directly to dedicated Landscape Registration Page */}
        <div className="delivery-mode-tabs">
          <button type="button" className="delivery-tab active">
            Sign In
          </button>
          <button
            type="button"
            className="delivery-tab"
            onClick={() => navigate('/delivery-register')}
          >
            Register Partner
          </button>
        </div>

        {authNotice && (
          <div className={`delivery-notice-banner delivery-notice-${authNotice.type}`} role="alert">
            {authNotice.type === 'pending' ? <Clock size={17} /> : <AlertCircle size={17} />}
            <span>{authNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleLoginSubmit} className="delivery-form">
          <div className="delivery-form-group">
            <input
              type="email"
              name="email"
              placeholder="Partner Email Address"
              value={email}
              required
              onChange={(e) => {
                setEmail(e.target.value);
                if (authNotice) setAuthNotice(null);
              }}
            />
            <Mail className="delivery-input-icon" size={18} />
          </div>

          <div className="delivery-form-group">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Password"
              value={password}
              required
              onChange={(e) => {
                setPassword(e.target.value);
                if (authNotice) setAuthNotice(null);
              }}
            />
            <Lock className="delivery-input-icon" size={18} />
            <button
              type="button"
              className="delivery-eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button type="submit" className="delivery-submit-btn" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In to Fleet'}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="delivery-demo-oneline">
          <span className="demo-oneline-badge">Demo</span>
          <div className="demo-oneline-text">
            <code>driver1@medipulse.com</code> &bull; <code>password123</code>
          </div>
          <button
            type="button"
            className="demo-oneline-btn"
            onClick={handleFillDemo}
            title="Click to fill credentials"
          >
            Auto-Fill
          </button>
        </div>

        <div className="delivery-footer">
          <div className="delivery-trust-row">
            <span><ShieldCheck size={14} color="#0d9488" /> Aadhaar &amp; 18+ Verified</span>
            <span><Truck size={14} color="#0d9488" /> DP After Approval</span>
          </div>
          <p className="delivery-toggle-text">
            New partner?{' '}
            <button
              type="button"
              onClick={() => navigate('/delivery-register')}
              className="delivery-toggle-link"
            >
              Open Registration Page →
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DeliveryAuth;
