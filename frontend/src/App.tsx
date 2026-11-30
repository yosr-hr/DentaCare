
import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";

import Welcome from "./pages/Welcome";
import AdminDashboard from "./pages/dashboards/AdminDashboard";
import DentistDashboard from "./pages/dashboards/DentistDashboard";
import ReceptionistDashboard from "./pages/dashboards/ReceptionistDashboard";
import Patients from "./pages/dashboards/Patients";
import DentistPatients from "./pages/dashboards/DentistPatients";
import DentistPatientTreatments from "./pages/dashboards/DentistPatientTreatments";
import Appointments from "./pages/dashboards/Appointments";
import Dentists from "./pages/dashboards/Dentists";
import Treatments from "./pages/dashboards/Treatments";
import Billing from "./pages/dashboards/Billing";
import Reports from "./pages/dashboards/Reports";

import { useAuth } from "./context/AuthContext";

interface ProtectedRouteProps {
  allowedRole: string;
  children: ReactNode;
}

function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { isAuthenticated, roles } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (!roles.includes(allowedRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}

function RoleRedirect() {
  const { isAuthenticated, roles } = useAuth();

  if (!isAuthenticated) {
    return <Welcome />;
  }

  if (roles.includes("ADMIN")) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (roles.includes("DENTIST")) {
    return <Navigate to="/dentist/dashboard" replace />;
  }

  if (roles.includes("RECEPTIONIST")) {
    return <Navigate to="/receptionist/dashboard" replace />;
  }

  return <Navigate to="/unauthorized" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<RoleRedirect />} />

      {/* ADMIN */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/patients"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Patients />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/appointments"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Appointments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/dentists"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Dentists />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/treatments"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Treatments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/billing"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Billing />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRole="ADMIN">
            <Reports />
          </ProtectedRoute>
        }
      />

      {/* DENTIST */}
      <Route
        path="/dentist/dashboard"
        element={
          <ProtectedRoute allowedRole="DENTIST">
            <DentistDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dentist/patients"
        element={
          <ProtectedRoute allowedRole="DENTIST">
            <DentistPatients />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dentist/appointments"
        element={
          <ProtectedRoute allowedRole="DENTIST">
            <Appointments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/dentist/patient-treatments"
        element={
          <ProtectedRoute allowedRole="DENTIST">
            <DentistPatientTreatments />
          </ProtectedRoute>
        }
      />

      {/* RECEPTIONIST */}
      <Route
        path="/receptionist/dashboard"
        element={
          <ProtectedRoute allowedRole="RECEPTIONIST">
            <ReceptionistDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/receptionist/patients"
        element={
          <ProtectedRoute allowedRole="RECEPTIONIST">
            <Patients />
          </ProtectedRoute>
        }
      />

      <Route
        path="/receptionist/appointments"
        element={
          <ProtectedRoute allowedRole="RECEPTIONIST">
            <Appointments />
          </ProtectedRoute>
        }
      />

      <Route
        path="/unauthorized"
        element={
          <div className="p-10 text-center">
            <h1 className="text-2xl font-bold">Access Denied</h1>
            <p className="mt-2 text-slate-500">
              Your account does not have permission to access this page.
            </p>
          </div>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;

