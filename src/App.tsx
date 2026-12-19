import React from 'react';
import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom';
import {Toaster} from 'sonner';
import {ErrorBoundary} from './components/ErrorBoundary';
import {GatePassProvider, useGatePass} from './context/GatePassContext';
import FacultyDashboard from './pages/FacultyDashboard';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SecurityDashboard from './pages/SecurityDashboard';
import StudentDashboard from './pages/StudentDashboard';
import {UserRole} from './types/gatePass';

function ProtectedRoleRoute({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const {currentUser, authReady} = useGatePass();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F3F4F6] text-sm font-medium text-[#142440]">
        Loading Smart Gate Pass...
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser.role !== allowedRole) {
    return <Navigate to={`/${currentUser.role}`} replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <GatePassProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors closeButton />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/student"
              element={
                <ProtectedRoleRoute allowedRole={UserRole.STUDENT}>
                  <StudentDashboard />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="/faculty"
              element={
                <ProtectedRoleRoute allowedRole={UserRole.FACULTY}>
                  <FacultyDashboard />
                </ProtectedRoleRoute>
              }
            />
            <Route
              path="/security"
              element={
                <ProtectedRoleRoute allowedRole={UserRole.SECURITY}>
                  <SecurityDashboard />
                </ProtectedRoleRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </GatePassProvider>
    </ErrorBoundary>
  );
}
