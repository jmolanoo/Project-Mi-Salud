import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { useLanguage } from './context/LanguageContext';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';
import { AdminCatalogsPage } from './pages/admin/AdminCatalogsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { MedicalStaffListPage } from './pages/admin/MedicalStaffListPage';
import { RegisterStaffPage } from './pages/admin/RegisterStaffPage';
import { SupportStaffListPage } from './pages/admin/SupportStaffListPage';
import { CreatePasswordPage } from './pages/auth/CreatePasswordPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { SuccessRegistrationPage } from './pages/auth/SuccessRegistrationPage';
import { ValidateCodePage } from './pages/auth/ValidateCodePage';
import { HomePage } from './pages/home/HomePage';
import { AllAppointmentsPage } from './pages/medical-staff/AllAppointmentsPage';
import { AttendingAppointmentPage } from './pages/medical-staff/AttendingAppointmentPage';
import { DayAppointmentsPage } from './pages/medical-staff/DayAppointmentsPage';
import { MedicalDashboardPage } from './pages/medical-staff/MedicalDashboardPage';
import { MedicalPatientInfoPage } from './pages/medical-staff/MedicalPatientInfoPage';
import { MedicalPatientsPage } from './pages/medical-staff/MedicalPatientsPage';
import { MessagesPage } from './pages/messages/MessagesPage';
import { PatientAppointmentsPage } from './pages/patient/PatientAppointmentsPage';
import { PatientAuthorizationsPage } from './pages/patient/PatientAuthorizationsPage';
import { PatientDashboardPage } from './pages/patient/PatientDashboardPage';
import { PatientHistoryPage } from './pages/patient/PatientHistoryPage';
import { PatientMedicinesPage } from './pages/patient/PatientMedicinesPage';
import { PatientResultsPage } from './pages/patient/PatientResultsPage';
import { ScheduleAppointmentPage } from './pages/patient/ScheduleAppointmentPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { SupportAuthorizationsPage } from './pages/support-staff/SupportAuthorizationsPage';
import { SupportDashboardPage } from './pages/support-staff/SupportDashboardPage';
import { SupportPatientInfoPage } from './pages/support-staff/SupportPatientInfoPage';
import { SupportPatientsPage } from './pages/support-staff/SupportPatientsPage';
import { SupportReceptionPage } from './pages/support-staff/SupportReceptionPage';

export function App() {
  const location = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    const path = location.pathname;
    let subtitle = t('home');
    if (path.startsWith('/auth/login')) subtitle = t('login');
    else if (path.startsWith('/auth/forgot-password')) subtitle = t('recoverPasswordTitle');
    else if (path.startsWith('/auth/')) subtitle = t('register');
    else if (path.startsWith('/profile')) subtitle = t('profile');
    else if (path.includes('appointments')) subtitle = t('appointments');
    else if (path.includes('authorizations')) subtitle = t('authorizations');
    else if (path.includes('results')) subtitle = t('results');
    else if (path.includes('history')) subtitle = t('history');
    else if (path.includes('medicines')) subtitle = t('medicines');
    else if (path.includes('patients')) subtitle = t('allPatients');
    else if (path.includes('register-staff')) subtitle = t('registerStaff');
    else if (path.includes('requests')) subtitle = t('requestsManagement');
    else if (path.includes('catalogs')) subtitle = t('catalogsManagement');
    else if (path.includes('audit')) subtitle = t('auditLogsLink');
    else if (path.includes('messages')) subtitle = t('secureMessagingLink');
    else if (path.includes('reception')) subtitle = t('receptionDesk');
    else if (path.includes('support-staff')) subtitle = t('supportStaff');
    else if (path.includes('medical-staff')) subtitle = t('medicalStaff');
    document.title = `Mi Salud | ${subtitle}`;
  }, [location.pathname, t]);

  return (
    <Routes>
      {/* Public Home */}
      <Route path="/" element={<HomePage />} />
      <Route path="/home" element={<HomePage />} />
      <Route path="/home/MiSalud" element={<HomePage />} />

      {/* Auth */}
      <Route path="/auth/login" element={<LoginPage />} />
      <Route path="/auth/register" element={<RegisterPage />} />
      <Route path="/auth/validate-code" element={<ValidateCodePage />} />
      <Route path="/auth/create-password" element={<CreatePasswordPage />} />
      <Route path="/auth/success-registration" element={<SuccessRegistrationPage />} />
      <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />

      {/* Shared Authenticated Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/messages" element={<MessagesPage />} />
      </Route>

      {/* Patient Portal */}
      <Route element={<ProtectedRoute allowedRoles={['ROLE_PATIENT']} />}>
        <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
        <Route path="/patient/appointments" element={<PatientAppointmentsPage />} />
        <Route path="/patient/appointments/schedule" element={<ScheduleAppointmentPage />} />
        <Route path="/patient/authorizations" element={<PatientAuthorizationsPage />} />
        <Route path="/patient/results" element={<PatientResultsPage />} />
        <Route path="/patient/history" element={<PatientHistoryPage />} />
        <Route path="/patient/medicines" element={<PatientMedicinesPage />} />
      </Route>

      {/* Medical Staff Portal */}
      <Route element={<ProtectedRoute allowedRoles={['ROLE_MEDICAL_STAFF']} />}>
        <Route path="/medical-staff/dashboard" element={<MedicalDashboardPage />} />
        <Route path="/medical-staff/day-appointments" element={<DayAppointmentsPage />} />
        <Route
          path="/medical-staff/appointments/:id/attend"
          element={<AttendingAppointmentPage />}
        />
        <Route path="/medical-staff/all-appointments" element={<AllAppointmentsPage />} />
        <Route path="/medical-staff/patients" element={<MedicalPatientsPage />} />
        <Route path="/medical-staff/patients/:id" element={<MedicalPatientInfoPage />} />
      </Route>

      {/* Support Staff Portal */}
      <Route element={<ProtectedRoute allowedRoles={['ROLE_SUPPORT_STAFF']} />}>
        <Route path="/support-staff/dashboard" element={<SupportDashboardPage />} />
        <Route path="/support-staff/reception" element={<SupportReceptionPage />} />
        <Route path="/support-staff/patients" element={<SupportPatientsPage />} />
        <Route path="/support-staff/patients/:id" element={<SupportPatientInfoPage />} />
        <Route path="/support-staff/authorizations" element={<SupportAuthorizationsPage />} />
      </Route>

      {/* Admin Portal */}
      <Route element={<ProtectedRoute allowedRoles={['ROLE_ADMIN']} />}>
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/support-staff" element={<SupportStaffListPage />} />
        <Route path="/admin/medical-staff" element={<MedicalStaffListPage />} />
        <Route path="/admin/register-staff" element={<RegisterStaffPage />} />
        <Route path="/admin/requests" element={<AdminRequestsPage />} />
        <Route path="/admin/catalogs" element={<AdminCatalogsPage />} />
        <Route path="/admin/audit" element={<AdminAuditPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/home" replace />} />
    </Routes>
  );
}

export default App;
