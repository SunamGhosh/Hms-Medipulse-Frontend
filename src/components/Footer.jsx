import React from 'react';
import { Link } from 'react-router-dom';
import {
  Phone, Mail, MapPin, Truck, CheckCircle2, Shield
} from 'lucide-react';
import './Footer.css';

const FacebookIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M22.675 0h-21.35C.595 0 0 .593 0 1.326v21.348C0 23.407.595 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.324-.593 1.324-1.326V1.326C24 .593 23.405 0 22.675 0z" />
  </svg>
);

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
  </svg>
);

const YouTubeIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  </svg>
);

const LinkedInIcon = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const Footer = () => {
  const year = new Date().getFullYear();

  const scrollPageTop = (e) => {
    if (e.target.closest('a[href^="/"]')) {
      const toTop = () => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      };
      toTop();
      requestAnimationFrame(toTop);
    }
  };

  return (
    <footer className="mp-footer" id="contact" onClick={scrollPageTop}>
      <div className="mp-footer-accent-bar" />

      <div className="mp-footer-container">
        {/* Main E-Commerce / Healthcare Directory Grid */}
        <div className="mp-footer-grid">
          {/* Column 1: ABOUT */}
          <div className="mp-footer-col">
            <h4 className="mp-footer-heading">ABOUT</h4>
            <ul className="mp-footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/about">About MediPulse</Link></li>
              <li><Link to="/doctors">Consult Verified Doctors</Link></li>
              <li><Link to="/pharmacy">Online Pharmacy Store</Link></li>
              <li><Link to="/my-orders">Track Medicine Orders</Link></li>
            </ul>
          </div>

          {/* Column 2: PORTALS & PARTNERS */}
          <div className="mp-footer-col">
            <h4 className="mp-footer-heading">PORTALS &amp; PARTNERS</h4>
            <ul className="mp-footer-links">
              <li><Link to="/login">Login</Link></li>
              <li>
                <Link to="/delivery-auth" className="mp-footer-partner-link">
                  <Truck size={14} /> Delivery Partner Login
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="mp-footer-partner-link">
                  <Shield size={14} /> Admin Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: CONSUMER POLICY & ASSURANCE */}
          <div className="mp-footer-col">
            <h4 className="mp-footer-heading">CARE &amp; POLICIES</h4>
            <ul className="mp-footer-policy-list">
              <li><CheckCircle2 size={14} /> <span>100% Authentic Medicines</span></li>
              <li><CheckCircle2 size={14} /> <span>Instant Video &amp; Clinic Visits</span></li>
              <li><CheckCircle2 size={14} /> <span>100% Refund on Declined Visits</span></li>
              <li><CheckCircle2 size={14} /> <span>OTP-Verified Order Delivery</span></li>
              <li><CheckCircle2 size={14} /> <span>24&times;7 Healthcare Support</span></li>
            </ul>
          </div>

          {/* Column 4: REGISTERED OFFICE, CONTACT & SOCIAL */}
          <div className="mp-footer-col mp-footer-address-col">
            <h4 className="mp-footer-heading">REGISTERED OFFICE ADDRESS</h4>
            <div className="mp-footer-address-block">
              <div className="mp-footer-brand-inline">
                <img src="/img/logo.jpeg" alt="MediPulse Logo" className="mp-footer-logo-img" />
                <div>
                  <span className="mp-footer-brand-name">MediPulse</span>
                  <span className="mp-footer-brand-sub">Healthcare Systems</span>
                </div>
              </div>

              <ul className="mp-footer-contact">
                <li>
                  <MapPin size={16} className="mp-footer-contact-icon" />
                  <span>Jamshedpur, Jharkhand</span>
                </li>
                <li>
                  <Mail size={16} className="mp-footer-contact-icon" />
                  <a href="mailto:support@medipulse.com">support@medipulse.com</a>
                </li>
                <li>
                  <Phone size={16} className="mp-footer-contact-icon" />
                  <a href="tel:+9118001204500">+91 1800-120-4500</a>
                </li>
              </ul>
            </div>

            <div className="mp-footer-social-section">
              <span className="mp-footer-social-title">KEEP IN TOUCH</span>
              <div className="mp-footer-social-row">
                <a
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mp-social-btn mp-social-fb"
                  aria-label="Facebook"
                  title="Facebook"
                >
                  <FacebookIcon />
                </a>
                <a
                  href="https://www.instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mp-social-btn mp-social-ig"
                  aria-label="Instagram"
                  title="Instagram"
                >
                  <InstagramIcon />
                </a>
                <a
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mp-social-btn mp-social-yt"
                  aria-label="YouTube"
                  title="YouTube"
                >
                  <YouTubeIcon />
                </a>
                <a
                  href="https://www.linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mp-social-btn mp-social-li"
                  aria-label="LinkedIn"
                  title="LinkedIn"
                >
                  <LinkedInIcon />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mp-footer-bottom">
          <p className="mp-footer-concern">
            In case of any concern, <a href="mailto:support@medipulse.com">Contact Us</a>
          </p>
          <p className="mp-footer-copy">
            &copy; {year} MediPulse Healthcare Systems. All rights reserved.
          </p>
          <div className="mp-footer-bottom-links">
            <Link to="/about">About</Link>
            <span>|</span>
            <Link to="/doctors">Doctors</Link>
            <span>|</span>
            <Link to="/pharmacy">Pharmacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
