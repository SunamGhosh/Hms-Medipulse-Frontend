import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Mail, Lock, User, Phone, Truck, ArrowRight, Eye, EyeOff,
  ArrowLeft, ShieldCheck, Zap, Clock, AlertCircle
} from 'lucide-react';
import Header from '../components/Header';
import API_BASE_URL from '../config/api';
import './DeliveryAuth.css';

const DeliveryAuth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [authNotice, setAuthNotice] = useState(null); // { type: 'pending' | 'error', text: string }

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    password: '',
    phone: '',
    vehicle_number: ''
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (authNotice) setAuthNotice(null);
  };

  const handleFillDemo = () => {
    setIsLogin(true);
    setAuthNotice(null);
    setFormData(prev => ({
      ...prev,
      email: 'driver1@medipulse.com',
      password: 'password123'
    }));
    toast.success('Driver credentials loaded!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAuthNotice(null);

    try {
      const endpoint = isLogin ? '/delivery/login' : '/delivery/register';
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (data.success) {
        if (!isLogin || data.pendingApproval || !data.token) {
          const msg = data.message || 'Registration request submitted! Please wait for Admin approval before logging in.';
          toast.success(msg);
          setAuthNotice({ type: 'pending', text: msg });
          setIsLogin(true);
          setFormData(prev => ({
            ...prev,
            first_name: '',
            last_name: '',
            phone: '',
            vehicle_number: '',
            password: ''
          }));
          return;
        }

        toast.success(data.message || 'Login successful!');
        localStorage.setItem('deliveryToken', data.token);
        localStorage.setItem('deliveryBoy', JSON.stringify(data.deliveryBoy));
        setTimeout(() => navigate('/delivery-dashboard'), 900);
      } else {
        const msg = data.message || 'Authentication failed';
        toast.error(msg);
        if (response.status === 403 || data.approval_status) {
          setAuthNotice({
            type: data.approval_status === 'pending' ? 'pending' : 'error',
            text: msg
          });
        } else {
          setAuthNotice({ type: 'error', text: msg });
        }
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

      {/* Animated MediPulse background shapes */}
      <div className="delivery-bg-shape delivery-shape-1"></div>
      <div className="delivery-bg-shape delivery-shape-2"></div>
      <div className="delivery-bg-shape delivery-shape-3"></div>

      <div className="delivery-auth-card">
        {/* Top Back Navigation & Badge */}
        <div className="delivery-back-row">
          <Link to="/" className="delivery-back-pill">
            <ArrowLeft size={15} />
            <span>Back to Home</span>
          </Link>
          <span className="delivery-tag">
            <Zap size={13} color="#0d9488" /> Fleet Partner
          </span>
        </div>

        {/* Brand Header */}
        <div className="delivery-header">
          <div className="delivery-logo-squircle">
            <Truck size={32} strokeWidth={2.2} />
          </div>
          <h2>{isLogin ? 'Delivery Partner' : 'Join Our Fleet'}</h2>
          <p>
            {isLogin
              ? 'Sign in to access your assigned orders, routes & OTPs'
              : 'Submit your details for Admin approval to become a partner'}
          </p>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="delivery-mode-tabs">
          <button
            type="button"
            className={`delivery-tab ${isLogin ? 'active' : ''}`}
            onClick={() => { setIsLogin(true); setAuthNotice(null); }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`delivery-tab ${!isLogin ? 'active' : ''}`}
            onClick={() => { setIsLogin(false); setAuthNotice(null); }}
          >
            Register Partner
          </button>
        </div>

        {/* Approval / Error Banner */}
        {authNotice && (
          <div className={`delivery-notice-banner delivery-notice-${authNotice.type}`} role="alert">
            {authNotice.type === 'pending' ? <Clock size={17} /> : <AlertCircle size={17} />}
            <span>{authNotice.text}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="delivery-form">
          {!isLogin && (
            <div className="delivery-name-row">
              <div className="delivery-form-group">
                <input
                  type="text"
                  name="first_name"
                  placeholder="First Name"
                  value={formData.first_name}
                  required
                  onChange={handleInputChange}
                />
                <User className="delivery-input-icon" size={18} />
              </div>
              <div className="delivery-form-group">
                <input
                  type="text"
                  name="last_name"
                  placeholder="Last Name"
                  value={formData.last_name}
                  required
                  onChange={handleInputChange}
                />
                <User className="delivery-input-icon" size={18} />
              </div>
            </div>
          )}

          <div className="delivery-form-group">
            <input
              type="email"
              name="email"
              placeholder="Partner Email Address"
              value={formData.email}
              required
              onChange={handleInputChange}
            />
            <Mail className="delivery-input-icon" size={18} />
          </div>

          {!isLogin && (
            <>
              <div className="delivery-form-group">
                <input
                  type="tel"
                  name="phone"
                  placeholder="Mobile Number"
                  value={formData.phone}
                  required
                  onChange={handleInputChange}
                />
                <Phone className="delivery-input-icon" size={18} />
              </div>
              <div className="delivery-form-group">
                <input
                  type="text"
                  name="vehicle_number"
                  placeholder="Vehicle Number (e.g. DL 01 AB 1234)"
                  value={formData.vehicle_number}
                  required
                  onChange={handleInputChange}
                />
                <Truck className="delivery-input-icon" size={18} />
              </div>
            </>
          )}

          <div className="delivery-form-group">
            <input
              type={showPassword ? 'text' : 'password'}
              name="password"
              placeholder="Password"
              value={formData.password}
              required
              onChange={handleInputChange}
            />
            <Lock className="delivery-input-icon" size={18} />
            <button
              type="button"
              className="delivery-eye-btn"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button type="submit" className="delivery-submit-btn" disabled={loading}>
            {loading ? 'Processing...' : (isLogin ? 'Sign In to Fleet' : 'Submit Registration Request')}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        {/* Single-line Demo Credentials */}
        {isLogin && (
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
        )}

        {/* Footer Badges & Toggle */}
        <div className="delivery-footer">
          <div className="delivery-trust-row">
            <span><ShieldCheck size={14} color="#0d9488" /> SSL Secured</span>
            <span><Truck size={14} color="#0d9488" /> Real-time GPS</span>
          </div>
          <p className="delivery-toggle-text">
            {isLogin ? 'Need to register a vehicle?' : 'Already an approved partner?'}{' '}
            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setShowPassword(false);
                setAuthNotice(null);
              }}
              className="delivery-toggle-link"
            >
              {isLogin ? 'Register Here →' : 'Sign In Here →'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export default DeliveryAuth;
