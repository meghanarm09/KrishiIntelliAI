import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';
import RoleSidebar from './RoleSidebar';

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { role, isAuthenticated, loading, authError } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <LoadingSpinner message="Checking authentication..." size="large" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          authError: authError || (!role ? 'Your account role could not be verified. Please sign in again.' : ''),
        }}
        replace
      />
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    const dashboardPaths = {
      farmer: '/farmer/dashboard',
      buyer: '/buyer/dashboard',
      transporter: '/transporter/dashboard',
    };
    const fallbackPath = dashboardPaths[role];
    if (!fallbackPath) {
      return (
        <Navigate
          to="/login"
          state={{ authError: 'Your account role is invalid. Please sign in again or contact support.' }}
          replace
        />
      );
    }
    return <Navigate to={fallbackPath} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <RoleSidebar />
      <div className="min-w-0 flex-1">
        {location.state?.successMessage && (
          <div
            role="status"
            className="mx-4 mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 sm:mx-6 lg:mx-8"
          >
            {location.state.successMessage}
          </div>
        )}
        {children}
      </div>
    </div>
  );
};

export default ProtectedRoute;
