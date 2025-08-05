import React, { createContext, useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';

// Create the context
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('authToken'));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load user data if token exists
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const userData = await api.auth.getCurrentUser();
        setUser(userData);
        setLoading(false);
      } catch (err) {
        console.error('Error loading user:', err.message);
        localStorage.removeItem('authToken');
        setToken(null);
        setUser(null);
        setError('Authentication failed');
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // Register user
  const register = async (formData) => {
    try {
      const res = await api.users.create(formData);
      setToken(res.token);
      localStorage.setItem('authToken', res.token);
      setUser(res.user);
      toast.success('Registration successful!');
      return res;
    } catch (err) {
      const errorMsg = err.message || 'Registration failed';
      setError(errorMsg);
      toast.error(errorMsg);
      setLoading(false);
      throw err;
    }
  };

  // Login user
  const login = async (formData) => {
    try {
      setLoading(true);
      const res = await api.auth.login(formData);
      localStorage.setItem('authToken', res.token);
      setToken(res.token);
      toast.success('Login successful!');
      return true;
    } catch (err) {
      const errorMsg = err.message || 'Login failed';
      setError(errorMsg);
      toast.error(errorMsg);
      setLoading(false);
      return false;
    }
  };

  // Logout user
  const logout = () => {
    localStorage.removeItem('authToken');
    setToken(null);
    setUser(null);
    toast.info('Logged out successfully');
  };

  // Clear errors
  const clearErrors = () => {
    setError(null);
  };

  // Check if user has a specific role
  const hasRole = (role) => {
    if (!user) return false;
    if (Array.isArray(role)) {
      return role.includes(user.role);
    }
    return user.role === role;
  };

  // Check if user is admin
  const isAdmin = () => {
    return user && user.role === 'admin';
  };

  // Check if user is attendant
  const isAttendant = () => {
    return user && user.role === 'attendant';
  };

  // Check if user has permission for a specific action
  const hasPermission = (permission) => {
    if (!user) return false;
    
    // Define permissions based on roles
    const permissions = {
      admin: [
        'manage_users',
        'manage_menu',
        'manage_customers',
        'send_communications',
        'view_reports',
        'manage_settings',
        'track_orders'
      ],
      attendant: [
        'manage_menu',
        'manage_customers',
        'send_communications',
        'view_reports',
        'track_orders'
      ]
    };
    
    // Get permissions for the user's role
    const userPermissions = permissions[user.role] || [];
    
    // Check if the user has the requested permission
    return userPermissions.includes(permission);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        register,
        login,
        logout,
        clearErrors,
        isAuthenticated: !!user,
        hasRole,
        isAdmin,
        isAttendant,
        hasPermission
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
