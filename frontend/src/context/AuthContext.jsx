import React, { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

export const isValidRole = (role) => ['farmer', 'buyer', 'transporter'].includes(role);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('krishi_token') || null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const clearAuth = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('krishi_token');
    localStorage.removeItem('krishi_user');
  };

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuth();
      setAuthError('Your session has expired. Please sign in again.');
    };
    window.addEventListener('krishi:unauthorized', handleUnauthorized);

    const checkAuth = async () => {
      const storedToken = localStorage.getItem('krishi_token');
      if (storedToken) {
        try {
          const res = await authAPI.getMe();
          if (res.data.success && isValidRole(res.data.user?.role)) {
            setUser(res.data.user);
            setToken(storedToken);
            localStorage.setItem('krishi_user', JSON.stringify(res.data.user));
          } else {
            clearAuth();
            setAuthError('Your account role could not be verified. Please sign in again or contact support.');
          }
        } catch (err) {
          clearAuth();
          setAuthError(err.response?.data?.message || 'Your session could not be verified. Please sign in again.');
        }
      }
      setLoading(false);
    };

    checkAuth();
    return () => window.removeEventListener('krishi:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    try {
      const res = await authAPI.login({ email, password });
      if (res.data.success && res.data.token && isValidRole(res.data.user?.role)) {
        setUser(res.data.user);
        setToken(res.data.token);
        setAuthError('');
        localStorage.setItem('krishi_token', res.data.token);
        localStorage.setItem('krishi_user', JSON.stringify(res.data.user));
        return { success: true, user: res.data.user };
      }
      return {
        success: false,
        message: res.data.message || 'The server returned an invalid account role. Please contact support.',
      };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Login failed. Please verify credentials.',
      };
    }
  };

  const register = async (userData) => {
    try {
      const res = await authAPI.register(userData);
      if (res.data.success && res.data.token && isValidRole(res.data.user?.role)) {
        setUser(res.data.user);
        setToken(res.data.token);
        setAuthError('');
        localStorage.setItem('krishi_token', res.data.token);
        localStorage.setItem('krishi_user', JSON.stringify(res.data.user));
        return { success: true, user: res.data.user };
      }
      return {
        success: false,
        message: res.data.message || 'The server returned an invalid account role. Please contact support.',
      };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Registration failed.',
      };
    }
  };

  const logout = () => {
    clearAuth();
    setAuthError('');
  };

  const updateUser = (updatedUser) => {
    if (!updatedUser || !isValidRole(updatedUser.role)) {
      clearAuth();
      setAuthError('Your account role could not be verified. Please sign in again or contact support.');
      return;
    }
    setUser(updatedUser);
    localStorage.setItem('krishi_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role,
        loading,
        authError,
        login,
        register,
        logout,
        updateUser,
        isAuthenticated: !!user && !!token && isValidRole(user.role),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
