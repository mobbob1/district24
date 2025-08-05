import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { Container } from 'react-bootstrap';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

// Layout Components
import Header from './components/layout/Header';
import Footer from './components/layout/Footer';
import Sidebar from './components/layout/Sidebar';
import CustomerNavbar from './components/layout/CustomerNavbar';

// Page Components
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import CustomerForm from './pages/CustomerForm';
import CustomerList from './pages/CustomerList';
import OrderTracking from './pages/OrderTracking';
import OrderHistory from './pages/OrderHistory';
import Communications from './pages/Communications';
import MenuManagement from './pages/MenuManagement';
import NotFound from './pages/NotFound';
import Settings from './pages/Settings';
import UserManagement from './pages/UserManagement';
import AdminDashboard from './pages/AdminDashboard';
import DebugForm from './pages/DebugForm';
import PendingOrders from './pages/PendingOrders';

// Customer Pages
import CustomerLogin from './pages/CustomerLogin';
import CustomerRegister from './pages/CustomerRegister';
import CustomerDashboard from './pages/CustomerDashboard';
import CustomerOrder from './pages/CustomerOrder';
import CustomerFeedback from './pages/CustomerFeedback';
import CustomerRewards from './pages/CustomerRewards';
import CustomerHome from './pages/CustomerHome';

// Context
import { AuthProvider, AuthContext } from './context/AuthContext';

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <AuthProvider>
      <div className="app-container">
        <ToastContainer position="top-right" autoClose={3000} />
        
        <Routes>
          {/* Customer Routes */}
          <Route path="/customer/*" element={<CustomerLayout />} />
          
          {/* Staff Routes */}
          <Route path="/*" element={<StaffLayout toggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen} />} />
        </Routes>
      </div>
    </AuthProvider>
  );
}

// Customer Layout with its own routes
function CustomerLayout() {
  return (
    <>
      <CustomerNavbar />
      <Container className="mt-4 mb-5">
        <Routes>
          <Route path="login" element={<CustomerLogin />} />
          <Route path="register" element={<CustomerRegister />} />
          <Route path="dashboard" element={
            <CustomerProtectedRoute>
              <CustomerDashboard />
            </CustomerProtectedRoute>
          } />
          <Route path="order" element={
            <CustomerProtectedRoute>
              <CustomerOrder />
            </CustomerProtectedRoute>
          } />
          <Route path="feedback" element={
            <CustomerProtectedRoute>
              <CustomerFeedback />
            </CustomerProtectedRoute>
          } />
          <Route path="rewards" element={
            <CustomerProtectedRoute>
              <CustomerRewards />
            </CustomerProtectedRoute>
          } />
          <Route path="home" element={
            <CustomerProtectedRoute>
              <CustomerHome />
            </CustomerProtectedRoute>
          } />
          <Route path="/" element={<Navigate to="/customer/login" replace />} />
          <Route path="*" element={<Navigate to="/customer/login" replace />} />
        </Routes>
      </Container>
      <Footer />
    </>
  );
}

// Staff Layout with its own routes
function StaffLayout({ toggleSidebar, sidebarOpen }) {
  return (
    <>
      <Header toggleSidebar={toggleSidebar} />
      <div className="main-content">
        <Sidebar isOpen={sidebarOpen} />
        <div className={`content ${sidebarOpen ? 'sidebar-open' : ''}`}>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Navigate to="/customer/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/customer-form" element={<CustomerForm />} />
            <Route path="/track-order" element={<OrderTracking />} />
            
            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/customers" element={
              <ProtectedRoute requiredRoles="admin">
                <CustomerList />
              </ProtectedRoute>
            } />
            <Route path="/admin-dashboard" element={
              <ProtectedRoute requiredRoles="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/order-tracking" element={
              <ProtectedRoute>
                <OrderTracking />
              </ProtectedRoute>
            } />
            <Route path="/order-history" element={
              <ProtectedRoute>
                <OrderHistory />
              </ProtectedRoute>
            } />
            <Route path="/pending-orders" element={
              <ProtectedRoute>
                <PendingOrders />
              </ProtectedRoute>
            } />
            <Route path="/communications" element={
              <ProtectedRoute>
                <Communications />
              </ProtectedRoute>
            } />
            <Route path="/menu-management" element={
              <ProtectedRoute requiredRoles="admin">
                <MenuManagement />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute requiredRoles="admin">
                <Settings />
              </ProtectedRoute>
            } />
            <Route path="/user-management" element={
              <ProtectedRoute requiredRoles="admin">
                <UserManagement />
              </ProtectedRoute>
            } />
            <Route path="/debug" element={<DebugForm />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </div>
      <Footer />
    </>
  );
}

// Protected Route Component for staff
function ProtectedRoute({ children, requiredRoles }) {
  const { isAuthenticated, user } = useContext(AuthContext);
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (requiredRoles && user?.role !== requiredRoles) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
}

// Protected Route Component for customers
function CustomerProtectedRoute({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    const token = localStorage.getItem('customer_token');
    const customerInfo = localStorage.getItem('customer_info');
    
    if (token && customerInfo) {
      setIsAuthenticated(true);
    } else {
      setIsAuthenticated(false);
    }
    
    setLoading(false);
  }, []);
  
  if (loading) {
    return <div className="text-center py-5">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/customer/login" replace />;
  }
  
  return children;
}

export default App;
