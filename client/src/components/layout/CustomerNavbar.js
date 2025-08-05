import React, { useState, useEffect } from 'react';
import { Navbar, Nav, Container, Button } from 'react-bootstrap';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FaUser, FaSignOutAlt, FaHome, FaUtensils, FaComment, FaGift } from 'react-icons/fa';

const CustomerNavbar = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check if customer is logged in
    const token = localStorage.getItem('customer_token');
    const customerInfo = localStorage.getItem('customer_info');
    
    if (token && customerInfo) {
      setIsAuthenticated(true);
      try {
        const customer = JSON.parse(customerInfo);
        setCustomerName(customer.name);
      } catch (error) {
        console.error('Error parsing customer info:', error);
      }
    } else {
      setIsAuthenticated(false);
      setCustomerName('');
    }
  }, [location.pathname]); // Re-check when route changes

  const handleLogout = () => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_info');
    setIsAuthenticated(false);
    navigate('/customer/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={Link} to="/customer/home">
          District 24 Restaurant
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="customer-navbar-nav" />
        <Navbar.Collapse id="customer-navbar-nav">
          <Nav className="me-auto">
            <Nav.Link as={Link} to="/customer/home" className="d-flex align-items-center">
              <FaHome className="me-1" /> Home
            </Nav.Link>
            
            {isAuthenticated ? (
              <>
                <Nav.Link as={Link} to="/customer/order" className="d-flex align-items-center">
                  <FaUtensils className="me-1" /> Order Food
                </Nav.Link>
                <Nav.Link as={Link} to="/customer/feedback" className="d-flex align-items-center">
                  <FaComment className="me-1" /> Feedback
                </Nav.Link>
                <Nav.Link as={Link} to="/customer/rewards" className="d-flex align-items-center">
                  <FaGift className="me-1" /> Rewards
                </Nav.Link>
              </>
            ) : (
              <>
                <Nav.Link as={Link} to="/customer/login">Login</Nav.Link>
                <Nav.Link as={Link} to="/customer/register">Register</Nav.Link>
              </>
            )}
          </Nav>
          
          {isAuthenticated && (
            <Nav>
              <Navbar.Text className="me-3">
                Welcome, {customerName}
              </Navbar.Text>
              <Button 
                variant="outline-light" 
                size="sm" 
                onClick={handleLogout}
                className="d-flex align-items-center"
              >
                <FaSignOutAlt className="me-1" /> Logout
              </Button>
            </Nav>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default CustomerNavbar;
