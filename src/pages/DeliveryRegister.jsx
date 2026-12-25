import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Mail,
  Lock,
  User,
  Phone,
  Truck,
  ArrowRight,
  Eye,
  EyeOff,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  MapPin,
  CreditCard,
  Upload,
  GraduationCap,
  CheckCircle2,
  Camera,
  LogIn,
  UserCheck,
  FileBadge,
} from 'lucide-react';
import API_BASE_URL from '../config/api';
import './DeliveryRegister.css';

const ELIGIBLE_EDUCATIONS = ['12th Pass', 'Diploma / ITI', 'Graduate', 'Post Graduate'];

const calculateAge = (dobStr) => {
  if (!dobStr) return null;
  const birth = new Date(dobStr);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const INITIAL_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  password: '',
  phone: '',
  address: '',
  dob: '',
  is_18_plus: null,
  aadhar_number: '',
  aadhar_verified: false,
  education: '12th Pass',
  education_confirmed: false,
  has_vehicle: null,
  vehicle_number: '',
  driving_license_number: '',
};

const DeliveryRegister = () => {
  const navigate = useNavigate();
  const [regStep, setRegStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [aadharFile, setAadharFile] = useState(null);
  const [aadharPreview, setAadharPreview] = useState('');
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState('');
  const [licenseFile, setLicenseFile] = useState(null);
  const [licensePreview, setLicensePreview] = useState('');

  const age = useMemo(() => calculateAge(formData.dob), [formData.dob]);
  const cleanAadhar = formData.aadhar_number.replace(/\s+/g, '');
  const isAadharFormatValid = /^[2-9]\d{11}$/.test(cleanAadhar);
  const isEducationEligible = ELIGIBLE_EDUCATIONS.includes(formData.education);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'aadhar_number' ? { aadhar_verified: false } : {}),
    }));
    if (errorBanner) setErrorBanner('');
  };

  const handleFilePick = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, WEBP)');
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    if (type === 'aadhar') {
      setAadharFile(file);
      setAadharPreview(previewUrl);
    } else if (type === 'profile') {
      setProfileFile(file);
      setProfilePreview(previewUrl);
    } else if (type === 'license') {
      setLicenseFile(file);
      setLicensePreview(previewUrl);
    }
  };

  const handleVerifyAadharClick = () => {
    if (!isAadharFormatValid) {
      toast.error('Enter a valid 12-digit Aadhaar number (first digit 2–9)');
      return;
    }
    setFormData((prev) => ({ ...prev, aadhar_verified: true }));
    toast.success('Aadhaar number verified!');
  };

  const validateStep1 = () => {
    if (
      !formData.first_name.trim() ||
      !formData.last_name.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.phone.trim() ||
      !formData.address.trim() ||
      !formData.dob
    ) {
      toast.error('Please complete all personal details in Step 1');
      return false;
    }
    if (!/^\d{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      toast.error('Please enter a valid 10-digit mobile number');
      return false;
    }
    if (age === null || age < 18 || formData.is_18_plus !== true) {
      toast.error('You must be 18 years or above and confirm "Yes, I am 18+"');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!isAadharFormatValid) {
      toast.error('Please enter a valid 12-digit Aadhaar card number');
      return false;
    }
    if (!formData.aadhar_verified) {
      toast.error('Please click "Verify Aadhaar" to confirm your Aadhaar number');
      return false;
    }
    if (!aadharFile) {
      toast.error('Please upload your Aadhaar card photo');
      return false;
    }
    if (!profileFile) {
      toast.error('Please upload your Profile Photo (DP)');
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!isEducationEligible) {
      toast.error('Minimum 12th Pass educational qualification is required');
      return false;
    }
    if (!formData.education_confirmed) {
      toast.error('Please confirm your 12th Pass or higher qualification');
      return false;
    }
    if (formData.has_vehicle === null) {
      toast.error('Please select whether you have a vehicle (Yes / No)');
      return false;
    }
    if (formData.has_vehicle === true && !formData.driving_license_number.trim()) {
      toast.error('Driving Licence number is required when you have a vehicle');
      return false;
    }
    return true;
  };

  const handleNextStep = () => {
    if (regStep === 1 && validateStep1()) setRegStep(2);
    else if (regStep === 2 && validateStep2()) setRegStep(3);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep3()) return;

    setLoading(true);
    setErrorBanner('');

    try {
      const payload = new FormData();
      payload.append('first_name', formData.first_name.trim());
      payload.append('last_name', formData.last_name.trim());
      payload.append('email', formData.email.trim());
      payload.append('password', formData.password);
      payload.append('phone', formData.phone.trim());
      payload.append('address', formData.address.trim());
      payload.append('dob', formData.dob);
      payload.append('is_18_plus', 'true');
      payload.append('aadhar_number', cleanAadhar);
      payload.append('education', formData.education);
      payload.append('has_vehicle', String(formData.has_vehicle));
      if (formData.has_vehicle) {
        payload.append('vehicle_number', formData.vehicle_number.trim());
        payload.append('driving_license_number', formData.driving_license_number.trim());
      }
      if (aadharFile) payload.append('aadhar_card_img', aadharFile);
      if (profileFile) payload.append('profile_img', profileFile);
      if (formData.has_vehicle && licenseFile) payload.append('driving_license_img', licenseFile);

      const response = await fetch(`${API_BASE_URL}/delivery/register`, {
        method: 'POST',
        body: payload,
      });

      const data = await response.json();
      if (data.success) {
        const msg =
          data.message ||
          'Application submitted to Admin! Your DP and account will activate after approval.';
        toast.success(msg);
        navigate('/delivery-auth', {
          state: {
            pendingNotice: msg,
            registeredEmail: formData.email.trim(),
          },
        });
      } else {
        const msg = data.message || 'Registration failed';
        toast.error(msg);
        setErrorBanner(msg);
      }
    } catch {
      toast.error('Network error. Please make sure the backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const stepsMeta = [
    { num: 1, title: 'Personal & 18+ Check', sub: 'Name, address, phone & DOB', icon: UserCheck },
    { num: 2, title: 'Aadhaar & Profile DP', sub: '12-digit KYC & photo upload', icon: CreditCard },
    { num: 3, title: 'Education & Vehicle', sub: '12th Pass & driving licence', icon: FileBadge },
  ];

  return (
    <div className="dr-page">
      <Toaster position="top-center" containerStyle={{ top: 24 }} />

      <div className="dr-shell-card">
        {/* Integrated Clean Top Header Bar (No Chatbot) */}
        <header className="dr-card-topbar">
          <Link to="/" className="dr-brand">
            <img src="/img/logo.jpeg" alt="MediPulse Logo" />
            <span>
              <strong>Medi</strong>Pulse
            </span>
          </Link>

          <div className="dr-top-right">
            <span className="dr-secure-tag">
              <ShieldCheck size={15} />
              <span>100% Secure</span>
            </span>
            <span className="dr-top-divider" />
            <Link to="/" className="dr-top-btn">
              <ArrowLeft size={14} />
              <span>Home</span>
            </Link>
            <Link to="/delivery-auth" className="dr-top-btn primary">
              <LogIn size={14} />
              <span>Partner Sign In</span>
            </Link>
          </div>
        </header>

        {/* Two-Pane Landscape Body */}
        <div className="dr-split-body">
          {/* Left Soft Mint Panel */}
          <aside className="dr-left-mint">
            <div className="dr-left-decor" aria-hidden="true">
              <span className="plus p1">+</span>
              <span className="plus p2">+</span>
              <span className="plus p3">+</span>
            </div>

            <div className="dr-intro-block">
              <span className="dr-kicker">
                <Truck size={13} /> Fleet Onboarding
              </span>
              <h1>
                Join MediPulse
                <span>Delivery Fleet</span>
              </h1>
              <p>
                Deliver trusted medicines across your city with verified handovers and transparent daily earnings.
              </p>
            </div>

            {/* White Floating Step Cards */}
            <div className="dr-step-cards" aria-label="Registration Steps">
              {stepsMeta.map((s) => {
                const IconComp = s.icon;
                const isActive = regStep === s.num;
                const isDone = regStep > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    disabled={!isDone}
                    onClick={() => isDone && setRegStep(s.num)}
                    className={`dr-step-card ${isActive ? 'active' : isDone ? 'done clickable' : ''}`}
                  >
                    <span className="dr-sc-num">{isDone ? '✓' : s.num}</span>
                    <span className="dr-sc-icon">
                      <IconComp size={16} />
                    </span>
                    <span className="dr-sc-copy">
                      <strong>{s.title}</strong>
                      <small>{s.sub}</small>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Perks Box + MediPulse Delivery Bag Vector Illustration */}
            <div className="dr-left-bottom">
              <div className="dr-perks-card">
                <div className="dr-perk-line">
                  <CheckCircle2 size={14} />
                  <span>Instant Aadhaar Format Verification</span>
                </div>
                <div className="dr-perk-line">
                  <CheckCircle2 size={14} />
                  <span>Bicycle, On-Foot &amp; Vehicle Friendly</span>
                </div>
                <div className="dr-perk-line">
                  <CheckCircle2 size={14} />
                  <span>Profile DP activates after Admin approval</span>
                </div>
              </div>

              <div className="dr-left-foot-row">
                <p className="dr-signin-link">
                  Already an approved partner?{' '}
                  <Link to="/delivery-auth">Sign in →</Link>
                </p>

                {/* Crisp Green Medical Delivery Kit Illustration */}
                <svg
                  className="dr-bag-svg"
                  viewBox="0 0 96 86"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <ellipse cx="48" cy="79" rx="32" ry="5" fill="#bbf7d0" opacity="0.7" />
                  <path d="M36 20C36 14.5 40.5 10 46 10H50C55.5 10 60 14.5 60 20V24H54V20C54 17.8 52.2 16 50 16H46C43.8 16 42 17.8 42 20V24H36V20Z" fill="#047857" />
                  <rect x="20" y="23" width="56" height="52" rx="11" fill="url(#bagGrad)" />
                  <rect x="20" y="23" width="56" height="15" rx="8" fill="#10b981" />
                  <circle cx="48" cy="54" r="13" fill="#ecfdf5" fillOpacity="0.95" />
                  <path d="M38 54H43L45.5 47L49 61L52 51.5L54 54H58" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M76 34C82 36 84 44 82 62" stroke="#065f46" strokeWidth="4" strokeLinecap="round" />
                  <defs>
                    <linearGradient id="bagGrad" x1="20" y1="23" x2="76" y2="75" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#22c55e" />
                      <stop offset="1" stopColor="#059669" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </aside>

          {/* Right White Form Panel */}
          <section className="dr-form-panel">
            <div className="dr-form-header">
              <div className="dr-header-top-meta">
                <span className="dr-step-tag">STEP {regStep} OF 3</span>
                <div className="dr-seg-progress" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={`dr-seg-bar ${regStep >= n ? 'filled' : ''}`} />
                  ))}
                </div>
              </div>
              <h2>
                {regStep === 1 && 'Personal Details & Age Verification'}
                {regStep === 2 && 'Aadhaar KYC & Profile Photo (DP)'}
                {regStep === 3 && 'Educational Background & Vehicle'}
              </h2>
              <p className="dr-form-sub">
                {regStep === 1 && 'Tell us who you are and confirm that you meet the 18+ age requirement.'}
                {regStep === 2 && 'Verify your 12-digit Aadhaar number and upload your ID & profile DP.'}
                {regStep === 3 && 'Confirm your 12th Pass education and add vehicle/licence details if applicable.'}
              </p>
            </div>

            {errorBanner && (
              <div className="dr-error-banner" role="alert">
                <AlertCircle size={17} />
                <span>{errorBanner}</span>
              </div>
            )}

            <form onSubmit={handleRegisterSubmit} className="dr-form-body">
              {regStep === 1 && (
                <div className="dr-step-content">
                  <div className="dr-grid-2">
                    <div className="dr-field">
                      <label htmlFor="dr-fname">
                        First Name <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <User size={16} className="dr-icon" />
                        <input
                          id="dr-fname"
                          type="text"
                          name="first_name"
                          placeholder="e.g. Rahul"
                          value={formData.first_name}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-lname">
                        Last Name <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <User size={16} className="dr-icon" />
                        <input
                          id="dr-lname"
                          type="text"
                          name="last_name"
                          placeholder="e.g. Kumar"
                          value={formData.last_name}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-email">
                        Email Address <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <Mail size={16} className="dr-icon" />
                        <input
                          id="dr-email"
                          type="email"
                          name="email"
                          placeholder="you@example.com"
                          value={formData.email}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-pass">
                        Create Password <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <Lock size={16} className="dr-icon" />
                        <input
                          id="dr-pass"
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          placeholder="Minimum 6 characters"
                          value={formData.password}
                          onChange={handleInputChange}
                          className="has-eye"
                        />
                        <button
                          type="button"
                          className="dr-eye-btn"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-phone">
                        Phone Number <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <Phone size={16} className="dr-icon" />
                        <input
                          id="dr-phone"
                          type="tel"
                          name="phone"
                          placeholder="10-digit mobile number"
                          value={formData.phone}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-addr">
                        Residential Address <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap">
                        <MapPin size={16} className="dr-icon" />
                        <input
                          id="dr-addr"
                          type="text"
                          name="address"
                          placeholder="Street, Area, City, PIN"
                          value={formData.address}
                          onChange={handleInputChange}
                        />
                      </div>
                    </div>

                    <div className="dr-field">
                      <label htmlFor="dr-dob">
                        Date of Birth (Must be 18+) <span className="req">*</span>
                      </label>
                      <div className="dr-input-wrap no-left-icon">
                        <input
                          id="dr-dob"
                          type="date"
                          name="dob"
                          max={new Date().toISOString().split('T')[0]}
                          value={formData.dob}
                          onChange={handleInputChange}
                        />
                      </div>
                      {age !== null && (
                        <span className={`dr-age-badge ${age >= 18 ? 'ok' : 'bad'}`}>
                          {age >= 18 ? <CheckCircle2 size={13} /> : <AlertCircle size={13} />}
                          Age: {age} yrs {age >= 18 ? '• Eligible (18+)' : '• Under 18'}
                        </span>
                      )}
                    </div>

                    <div className="dr-field">
                      <label>
                        Are you 18 years or above? <span className="req">*</span>
                      </label>
                      <div className="dr-toggle-row">
                        <button
                          type="button"
                          className={`dr-toggle-btn ${formData.is_18_plus === true ? 'selected ok' : ''}`}
                          onClick={() => setFormData((prev) => ({ ...prev, is_18_plus: true }))}
                        >
                          {formData.is_18_plus === true && <CheckCircle2 size={15} />}
                          <span>Yes, I am 18+</span>
                        </button>
                        <button
                          type="button"
                          className={`dr-toggle-btn ${formData.is_18_plus === false ? 'selected bad' : ''}`}
                          onClick={() => setFormData((prev) => ({ ...prev, is_18_plus: false }))}
                        >
                          <span>No</span>
                        </button>
                      </div>
                      {formData.is_18_plus === false && (
                        <span className="dr-field-err">Must be 18 years or older to apply.</span>
                      )}
                    </div>
                  </div>

                  <div className="dr-cta-center-wrap">
                    <button type="button" onClick={handleNextStep} className="dr-btn-primary wide">
                      <span>Continue</span>
                      <ArrowRight size={17} />
                    </button>
                    <span className="dr-safe-caption">
                      <ShieldCheck size={13} /> Your information is safe with us.
                    </span>
                  </div>
                </div>
              )}

              {regStep === 2 && (
                <div className="dr-step-content">
                  <div className="dr-field">
                    <label htmlFor="dr-aadhar">
                      12-Digit Aadhaar Card Number <span className="req">*</span>
                    </label>
                    <div className="dr-aadhar-bar">
                      <div className="dr-input-wrap" style={{ flex: 1 }}>
                        <CreditCard size={16} className="dr-icon" />
                        <input
                          id="dr-aadhar"
                          type="text"
                          name="aadhar_number"
                          maxLength={12}
                          placeholder="Enter 12-digit Aadhaar number"
                          value={formData.aadhar_number}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                            setFormData((prev) => ({
                              ...prev,
                              aadhar_number: digits,
                              aadhar_verified: false,
                            }));
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleVerifyAadharClick}
                        className={`dr-verify-btn ${formData.aadhar_verified ? 'verified' : ''}`}
                      >
                        {formData.aadhar_verified ? '✓ Aadhaar Verified' : 'Verify Aadhaar'}
                      </button>
                    </div>
                    {formData.aadhar_number && !isAadharFormatValid && (
                      <span className="dr-field-err">Enter a valid 12-digit Aadhaar (cannot start with 0 or 1).</span>
                    )}
                  </div>

                  <div className="dr-grid-2">
                    <div className="dr-field">
                      <label>
                        Aadhaar Card Photo <span className="req">*</span>
                      </label>
                      <label className="dr-upload-dropzone">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFilePick(e, 'aadhar')}
                          hidden
                        />
                        {aadharPreview ? (
                          <img src={aadharPreview} alt="Aadhaar Preview" className="dr-preview-rect" />
                        ) : (
                          <div className="dr-drop-inner">
                            <div className="dr-drop-icon">
                              <Upload size={20} />
                            </div>
                            <strong>Upload Aadhaar Front</strong>
                            <span>JPG, PNG up to 5MB</span>
                          </div>
                        )}
                      </label>
                    </div>

                    <div className="dr-field">
                      <label>
                        Profile Photo (DP) <span className="req">*</span>
                      </label>
                      <label className="dr-upload-dropzone">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleFilePick(e, 'profile')}
                          hidden
                        />
                        {profilePreview ? (
                          <div className="dr-dp-preview-wrap">
                            <img src={profilePreview} alt="Profile DP" className="dr-preview-dp" />
                            <span>Click to change DP</span>
                          </div>
                        ) : (
                          <div className="dr-drop-inner">
                            <div className="dr-drop-icon">
                              <Camera size={20} />
                            </div>
                            <strong>Upload Your Photo (DP)</strong>
                            <span>Activated after Admin approval</span>
                          </div>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="dr-footer-actions split">
                    <button type="button" onClick={() => setRegStep(1)} className="dr-btn-secondary">
                      <ArrowLeft size={16} /> Back
                    </button>
                    <button type="button" onClick={handleNextStep} className="dr-btn-primary">
                      <span>Continue</span>
                      <ArrowRight size={17} />
                    </button>
                  </div>
                </div>
              )}

              {regStep === 3 && (
                <div className="dr-step-content">
                  <div className="dr-grid-2">
                    <div className="dr-col-stack">
                      <div className="dr-field">
                        <label htmlFor="dr-edu">
                          Educational Qualification (Min. 12th Pass) <span className="req">*</span>
                        </label>
                        <div className="dr-input-wrap">
                          <GraduationCap size={16} className="dr-icon" />
                          <select
                            id="dr-edu"
                            name="education"
                            value={formData.education}
                            onChange={handleInputChange}
                          >
                            <option value="12th Pass">12th Pass</option>
                            <option value="Diploma / ITI">Diploma / ITI</option>
                            <option value="Graduate">Graduate</option>
                            <option value="Post Graduate">Post Graduate</option>
                            <option value="10th Pass / Below">10th Pass / Below</option>
                          </select>
                        </div>
                        {!isEducationEligible && (
                          <span className="dr-field-err">Minimum 12th Pass is required to qualify.</span>
                        )}
                      </div>

                      <label className="dr-confirm-check">
                        <input
                          type="checkbox"
                          name="education_confirmed"
                          checked={formData.education_confirmed}
                          onChange={handleInputChange}
                        />
                        <span>I confirm I have completed 12th Pass or above.</span>
                      </label>

                      <div className="dr-field">
                        <label>
                          Do you have a vehicle? <span className="req">*</span>
                        </label>
                        <div className="dr-toggle-row">
                          <button
                            type="button"
                            className={`dr-toggle-btn ${formData.has_vehicle === true ? 'selected ok' : ''}`}
                            onClick={() => setFormData((prev) => ({ ...prev, has_vehicle: true }))}
                          >
                            {formData.has_vehicle === true && <CheckCircle2 size={15} />}
                            <span>Yes, I have a vehicle</span>
                          </button>
                          <button
                            type="button"
                            className={`dr-toggle-btn ${formData.has_vehicle === false ? 'selected ok' : ''}`}
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                has_vehicle: false,
                                vehicle_number: '',
                                driving_license_number: '',
                              }))
                            }
                          >
                            {formData.has_vehicle === false && <CheckCircle2 size={15} />}
                            <span>No Vehicle</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="dr-col-stack">
                      {formData.has_vehicle === true ? (
                        <>
                          <div className="dr-field">
                            <label htmlFor="dr-dl">
                              Driving Licence Number <span className="req">*</span>
                            </label>
                            <div className="dr-input-wrap">
                              <CreditCard size={16} className="dr-icon" />
                              <input
                                id="dr-dl"
                                type="text"
                                name="driving_license_number"
                                placeholder="e.g. JH05 20210012345"
                                value={formData.driving_license_number}
                                onChange={handleInputChange}
                              />
                            </div>
                          </div>

                          <div className="dr-field">
                            <label htmlFor="dr-veh">Vehicle Number</label>
                            <div className="dr-input-wrap">
                              <Truck size={16} className="dr-icon" />
                              <input
                                id="dr-veh"
                                type="text"
                                name="vehicle_number"
                                placeholder="e.g. JH 05 AB 1234"
                                value={formData.vehicle_number}
                                onChange={handleInputChange}
                              />
                            </div>
                          </div>

                          <div className="dr-field">
                            <label>Driving Licence Photo (Optional)</label>
                            <label className="dr-upload-dropzone compact">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleFilePick(e, 'license')}
                                hidden
                              />
                              {licensePreview ? (
                                <img src={licensePreview} alt="Licence Preview" className="dr-preview-rect" />
                              ) : (
                                <div className="dr-drop-inner compact">
                                  <Upload size={17} />
                                  <span>Upload Driving Licence Image</span>
                                </div>
                              )}
                            </label>
                          </div>
                        </>
                      ) : (
                        <div className="dr-info-box">
                          <Truck size={26} color="#059669" />
                          <strong>
                            {formData.has_vehicle === false
                              ? 'Non-Motorized Partner Selected'
                              : 'Vehicle & Licence Verification'}
                          </strong>
                          <p>
                            {formData.has_vehicle === false
                              ? 'No vehicle required — you will be registered for bicycle or on-foot local pharmacy deliveries without a driving licence.'
                              : 'Choose "Yes" if you own a two-wheeler or vehicle to enter your Driving Licence, or "No" for bicycle/walking deliveries.'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="dr-review-strip">
                    <span><strong>Applicant:</strong> {formData.first_name} {formData.last_name}</span>
                    <span><strong>Age:</strong> {age ?? '—'} yrs (18+)</span>
                    <span><strong>Aadhaar:</strong> {formData.aadhar_verified ? '✓ Verified' : 'Pending'}</span>
                    <span><strong>DP:</strong> {profileFile ? '✓ Uploaded' : 'Missing'}</span>
                  </div>

                  <div className="dr-footer-actions split">
                    <button type="button" onClick={() => setRegStep(2)} className="dr-btn-secondary">
                      <ArrowLeft size={16} /> Back
                    </button>
                    <button type="submit" disabled={loading} className="dr-btn-primary">
                      <span>{loading ? 'Submitting Application...' : 'Submit Registration Form'}</span>
                      {!loading && <CheckCircle2 size={17} />}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default DeliveryRegister;
