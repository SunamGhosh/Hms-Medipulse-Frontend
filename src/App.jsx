import React, { useEffect, useLayoutEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login'; // Admin Login
import UserLogin from './pages/UserLogin'; // Patient Login
import AdminLayout from './components/AdminLayout';
import Dashboard from './pages/Dashboard';
import AddDoctor from './pages/AddDoctor';
import AddPharmacist from './pages/AddPharmacist';
import MedicinesList from './pages/MedicinesList';
import MedicineRequestsList from './pages/MedicineRequestsList';
import DoctorsList from './pages/DoctorsList';
import PharmacistsList from './pages/PharmacistsList';
import AppointmentsList from './pages/AppointmentsList';
import Home from './pages/Home';
import About from './pages/About';
import DoctorsPage from './pages/DoctorsPage';
import PharmacyPage from './pages/PharmacyPage';
import UserDashboard from './pages/UserDashboard';
import DoctorDashboard from './pages/DoctorDashboard';
import PharmacistDashboard from './pages/PharmacistDashboard';
import VideoCall from './pages/VideoCall';
import Cart from './pages/Cart';
import Wishlist from './pages/Wishlist';
import MyOrders from './pages/MyOrders';
import MedicalRecordsList from './pages/MedicalRecordsList';
import PatientsList from './pages/PatientsList';
import AdminSettings from './pages/AdminSettings';
import DeliveryAuth from './pages/DeliveryAuth';
import DeliveryRegister from './pages/DeliveryRegister';
import DeliveryDashboard from './pages/DeliveryDashboard';
import OrdersList from './pages/OrdersList';
import DeliveryPartnersList from './pages/DeliveryPartnersList';
import ContactUs from './pages/ContactUs';
import SavedAddresses from './pages/SavedAddresses';
import Coupons from './pages/Coupons';
import ReferFriend from './pages/ReferFriend';

import Chatbot from './components/Chatbot';
import ConfirmModalHost from './components/ConfirmModal';
import { Toaster } from 'react-hot-toast';

function App() {
  const location = useLocation();
  const hideChatbotPaths = ['/admin', '/doctor', '/pharmacist', '/video-call', '/delivery'];
  const shouldShowChatbot = !hideChatbotPaths.some(path => location.pathname.startsWith(path));

  useEffect(() => {
    const savedTheme = localStorage.getItem('medipulseTheme') === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    if (!location.hash) {
      const scrollToTop = () => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      };
      scrollToTop();
      const rafId = requestAnimationFrame(scrollToTop);
      const timerId = setTimeout(scrollToTop, 60);
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
      };
    }
  }, [location.pathname, location.hash]);
  return (
    <>
      <Toaster 
        position="top-right" 
        containerStyle={{
          top: 92,
        }}
        toastOptions={{
          style: {
            zIndex: 999999,
          },
        }}
      />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/doctors" element={<DoctorsPage />} />
        <Route path="/pharmacy" element={<PharmacyPage />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/wishlist" element={<Wishlist />} />
        <Route path="/my-orders" element={<MyOrders />} />
        <Route path="/addresses" element={<SavedAddresses />} />
        <Route path="/coupons" element={<Coupons />} />
        <Route path="/refer" element={<ReferFriend />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/admin/login" element={<Login />} />
        <Route path="/user/dashboard" element={<UserDashboard />} />
        <Route path="/doctor/login" element={<UserLogin />} />
        <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
        <Route path="/pharmacist/login" element={<UserLogin />} />
        <Route path="/pharmacist/dashboard" element={<PharmacistDashboard />} />
        <Route path="/delivery-auth" element={<DeliveryAuth />} />
        <Route path="/delivery-register" element={<DeliveryRegister />} />
        <Route path="/delivery-dashboard" element={<DeliveryDashboard />} />
        <Route path="/video-call/:roomId" element={<VideoCall />} />

        {/* Admin Protected Routes */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="add-doctor" element={<AddDoctor />} />
          <Route path="add-pharmacist" element={<AddPharmacist />} />
          <Route path="medicines" element={<MedicinesList />} />
          {/* Placeholders for other pages */}
          <Route path="patients" element={<PatientsList />} />
          <Route path="doctors" element={<DoctorsList />} />
          <Route path="pharmacists" element={<PharmacistsList />} />
          <Route path="appointments" element={<AppointmentsList />} />
          <Route path="orders" element={<OrdersList />} />
          <Route path="delivery-partners" element={<DeliveryPartnersList />} />
          <Route path="medicines" element={<MedicinesList />} />
          <Route path="medicine-requests" element={<MedicineRequestsList />} />
          <Route path="medical-records" element={<MedicalRecordsList />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      {shouldShowChatbot && <Chatbot />}
      <ConfirmModalHost />
    </>
  );
}

export default App;

