import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  FaHome, 
  FaUsers, 
  FaClipboardList, 
  FaHistory, 
  FaEnvelope, 
  FaUtensils,
  FaSignInAlt,
  FaUserPlus,
  FaCog,
  FaUserCog,
  FaListAlt
} from 'react-icons/fa';
import { AuthContext } from '../../context/AuthContext';

const Sidebar = ({ isOpen }) => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  
  // For development/testing - uncomment to see all menu items
  // const tempUser = user || { role: 'admin' };
  
  // Check if a menu item is active
  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  // Check if user has specific role
  const hasRole = (roles) => {
    if (!user) return false;
    if (Array.isArray(roles)) {
      return roles.includes(user.role);
    }
    return user.role === roles;
  };

  console.log('Sidebar rendering, user:', user); // Debug log to check authentication state

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <ul className="sidebar-menu">
        {/* Public links - always visible */}
        {!user && (
          <li className={isActive('/customer-form')}>
            <Link to="/customer-form">
              <FaUserPlus /> Customer Registration
            </Link>
          </li>
        )}
        
        {/* Dashboard link - always visible for authenticated users */}
        {user && (
          <li className={isActive('/dashboard')}>
            <Link to="/dashboard">
              <FaHome /> Dashboard
            </Link>
          </li>
        )}
        
        {/* Other menu items - require authentication */}
        {user && (
          <>
            {/* Customer Register/Order - visible to all staff */}
            <li className={isActive('/customer-form')}>
              <Link to="/customer-form">
                <FaUserPlus /> Customer Register/Order
              </Link>
            </li>
            
            {/* Customers - visible to admin and restaurant attendant */}
            {hasRole(['admin', 'restaurant attendant']) && (
              <li className={isActive('/customers')}>
                <Link to="/customers">
                  <FaUsers /> Customers
                </Link>
              </li>
            )}
            
            {/* Order Tracking - visible to all staff */}
            <li className={isActive('/order-tracking')}>
              <Link to="/order-tracking">
                <FaClipboardList /> Order Tracking
              </Link>
            </li>
            
            {/* Pending Orders - visible to all staff */}
            <li className={isActive('/pending-orders')}>
              <Link to="/pending-orders">
                <FaListAlt /> Pending Orders
              </Link>
            </li>
            
            {/* Order History - visible to admin only */}
            {hasRole('admin') && (
              <li className={isActive('/order-history')}>
                <Link to="/order-history">
                  <FaHistory /> Order History
                </Link>
              </li>
            )}
            
            {/* Communications - visible to admin only */}
            {hasRole('admin') && (
              <li className={isActive('/communications')}>
                <Link to="/communications">
                  <FaEnvelope /> Communications
                </Link>
              </li>
            )}
            
            {/* Menu Management - visible to admin only */}
            {hasRole('admin') && (
              <li className={isActive('/menu-management')}>
                <Link to="/menu-management">
                  <FaUtensils /> Menu Management
                </Link>
              </li>
            )}
            
            {/* Settings - visible to admin only */}
            {hasRole('admin') && (
              <li className={isActive('/settings')}>
                <Link to="/settings">
                  <FaCog /> Settings
                </Link>
              </li>
            )}
            
            {/* User Management - admin only */}
            {hasRole('admin') && (
              <li className={isActive('/user-management')}>
                <Link to="/user-management">
                  <FaUserCog /> User Management
                </Link>
              </li>
            )}
          </>
        )}
        
        {/* Login/Logout link */}
        {!user ? (
          <li className={isActive('/login')}>
            <Link to="/login">
              <FaSignInAlt /> Login
            </Link>
          </li>
        ) : null}
      </ul>
    </div>
  );
};

export default Sidebar;
