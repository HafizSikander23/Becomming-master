import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { PortalLayout } from './layouts/PortalLayout';
import { AffiliateLayout } from './layouts/AffiliateLayout';
import { PatientLayout } from './layouts/PatientLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { SessionBootstrap } from './components/SessionBootstrap';
import { ToastContainer } from './components/ui/ToastContainer';
import { LoginPage } from './pages/auth/LoginPage';
import { AffiliateSignupPage } from './pages/auth/AffiliateSignupPage';
import { PatientSignupPage } from './pages/auth/PatientSignupPage';
import { SignupChooserPage } from './pages/auth/SignupChooserPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { LandingPage } from './pages/LandingPage';
import { DashboardPage } from './pages/DashboardPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { PatientsPage } from './pages/PatientsPage';
import { PatientDetailPage } from './pages/PatientDetailPage';
import { LeadsPage } from './pages/LeadsPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { TreatmentsPage } from './pages/TreatmentsPage';
import { TreatmentDetailPage } from './pages/TreatmentDetailPage';
import { PharmaciesPage } from './pages/PharmaciesPage';
import { PharmacyDetailPage } from './pages/PharmacyDetailPage';
import { PartnersPage } from './pages/PartnersPage';
import { PartnerCreatePage } from './pages/PartnerCreatePage';
import { ProvidersPage } from './pages/ProvidersPage';
import { MessengerPage } from './pages/MessengerPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { SettingsPage } from './pages/SettingsPage';
import { AffiliateDashboardPage } from './pages/affiliate/AffiliateDashboardPage';
import { AffiliateOrdersPage } from './pages/affiliate/AffiliateOrdersPage';
import { AffiliateProductsPage } from './pages/affiliate/AffiliateProductsPage';
import { AffiliateRevenuePage } from './pages/affiliate/AffiliateRevenuePage';
import { AffiliateSettingsPage } from './pages/affiliate/AffiliateSettingsPage';
import { AffiliateStorefrontPage } from './pages/affiliate/AffiliateStorefrontPage';
import { PatientDashboardPage } from './pages/patient/PatientDashboardPage';
import { PatientProductsPage } from './pages/patient/PatientProductsPage';
import { PatientOrdersPage } from './pages/patient/PatientOrdersPage';
import { PatientOrderDetailPage } from './pages/patient/PatientOrderDetailPage';
import { PatientTransactionsPage } from './pages/patient/PatientTransactionsPage';
import { PatientSettingsPage } from './pages/patient/PatientSettingsPage';
import { PatientCheckoutPage } from './pages/patient/PatientCheckoutPage';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <SessionBootstrap>
          <Routes>
            {/* Public marketing site */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupChooserPage />} />
            <Route path="/affiliate/signup" element={<AffiliateSignupPage />} />
            <Route path="/patient/signup" element={<PatientSignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Affiliate partner portal */}
            <Route
              path="/affiliate"
              element={
                <ProtectedRoute>
                  <AffiliateLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AffiliateDashboardPage />} />
              <Route path="orders" element={<AffiliateOrdersPage />} />
              <Route path="products" element={<AffiliateProductsPage />} />
              <Route path="revenue" element={<AffiliateRevenuePage />} />
              <Route path="settings" element={<AffiliateSettingsPage />} />
              <Route path="storefront" element={<AffiliateStorefrontPage />} />
            </Route>

            {/* Patient portal */}
            <Route
              path="/patient"
              element={
                <ProtectedRoute>
                  <PatientLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<PatientDashboardPage />} />
              <Route path="products" element={<PatientProductsPage />} />
              <Route path="checkout" element={<PatientCheckoutPage />} />
              <Route path="orders" element={<PatientOrdersPage />} />
              <Route path="orders/:id" element={<PatientOrderDetailPage />} />
              <Route path="transactions" element={<PatientTransactionsPage />} />
              <Route path="settings" element={<PatientSettingsPage />} />
            </Route>

            {/* Protected Nested Master Admin Portal */}
            <Route
              element={
                <ProtectedRoute>
                  <PortalLayout />
                </ProtectedRoute>
              }
            >
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute requiredModule="dashboard">
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/command-center"
              element={
                <ProtectedRoute requiredModule="command_center">
                  <CommandCenterPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients"
              element={
                <ProtectedRoute requiredModule="patients">
                  <PatientsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/patients/:id"
              element={
                <ProtectedRoute requiredModule="patients">
                  <PatientDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/leads"
              element={
                <ProtectedRoute requiredModule="leads">
                  <LeadsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute requiredModule="orders">
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <ProtectedRoute requiredModule="orders">
                  <OrderDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/treatments"
              element={
                <ProtectedRoute requiredModule="treatments">
                  <TreatmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/treatments/new"
              element={
                <ProtectedRoute requiredModule="treatments">
                  <TreatmentDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/treatments/:id"
              element={
                <ProtectedRoute requiredModule="treatments">
                  <TreatmentDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacies"
              element={
                <ProtectedRoute requiredModule="pharmacies">
                  <PharmaciesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pharmacies/:id"
              element={
                <ProtectedRoute requiredModule="pharmacies">
                  <PharmacyDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/partners"
              element={
                <ProtectedRoute requiredModule="partners">
                  <PartnersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/partners/new"
              element={
                <ProtectedRoute requiredModule="partners">
                  <PartnerCreatePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/providers"
              element={
                <ProtectedRoute requiredModule="providers">
                  <ProvidersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messenger"
              element={
                <ProtectedRoute requiredModule="messenger">
                  <MessengerPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payments"
              element={
                <ProtectedRoute requiredModule="payments">
                  <PaymentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute requiredModule="settings">
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          <ToastContainer />
        </SessionBootstrap>
      </BrowserRouter>
    </MotionConfig>
  );
}
