import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Alert } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaUtensils, FaHistory, FaStar, FaSignOutAlt, FaUser } from 'react-icons/fa';

const CustomerDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check if customer is logged in
    const customerInfo = localStorage.getItem('customer_info');
    const token = localStorage.getItem('customer_token');
    
    if (!customerInfo || !token) {
      toast.error('Please log in to access your dashboard');
      navigate('/customer/login');
      return;
    }

    // Fetch customer profile
    const fetchProfile = async () => {
      try {
        const response = await axios.get(
          'http://localhost/district24/server/api_customer_auth.php?action=profile',
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (response.data.success) {
          setProfile(response.data.customer);
        } else {
          setError(response.data.msg || 'Failed to load profile');
          if (response.data.msg === 'Invalid token') {
            // Token expired or invalid
            localStorage.removeItem('customer_token');
            localStorage.removeItem('customer_info');
            navigate('/customer/login');
          }
        }
      } catch (err) {
        console.error('Error fetching profile:', err);
        setError('Network error. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_info');
    toast.success('You have been logged out successfully');
    navigate('/customer/login');
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <h3>Loading your profile...</h3>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-5">
        <Alert variant="danger">
          {error}
        </Alert>
        <div className="text-center mt-3">
          <Button variant="primary" onClick={() => navigate('/customer/login')}>
            Return to Login
          </Button>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <Row>
        <Col>
          <h2 className="mb-4">Welcome, {profile?.name || 'Customer'}</h2>
        </Col>
        <Col xs="auto">
          <Button variant="outline-danger" onClick={handleLogout}>
            <FaSignOutAlt /> Logout
          </Button>
        </Col>
      </Row>

      {/* Profile and Loyalty Card */}
      <Row className="mb-4">
        <Col md={6} className="mb-4 mb-md-0">
          <Card className="h-100 shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h3 className="h5 mb-0"><FaUser className="me-2" /> Your Profile</h3>
            </Card.Header>
            <Card.Body>
              <p><strong>Name:</strong> {profile?.name}</p>
              <p><strong>Username:</strong> {profile?.username}</p>
              <p><strong>Phone:</strong> {profile?.phone}</p>
              <p><strong>Email:</strong> {profile?.email || 'Not provided'}</p>
              <p><strong>Location:</strong> {profile?.location}</p>
              <div className="mt-3">
                <Link to="/customer/profile/edit" className="btn btn-outline-primary">
                  Edit Profile
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card className="h-100 shadow-sm">
            <Card.Header className="bg-success text-white">
              <h3 className="h5 mb-0">Loyalty Program</h3>
            </Card.Header>
            <Card.Body>
              <div className="text-center mb-4">
                <h2 className="display-4 text-success">{profile?.loyalty_points?.balance || 0}</h2>
                <p className="lead">Available Points</p>
              </div>
              <div className="mb-3">
                <p><strong>Total Points Earned:</strong> {profile?.loyalty_points?.total_earned || 0}</p>
                <p><strong>Points Redeemed:</strong> {profile?.loyalty_points?.total_redeemed || 0}</p>
              </div>
              <div className="d-grid gap-2">
                <Button variant="success" as={Link} to="/customer/rewards">
                  View Rewards
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Quick Actions */}
      <h3 className="mb-3">Quick Actions</h3>
      <Row>
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm">
            <Card.Body className="text-center py-4">
              <FaUtensils className="display-1 text-primary mb-3" />
              <h4>Order Food</h4>
              <p>Browse our menu and place your order</p>
              <div className="d-grid">
                <Button variant="primary" as={Link} to="/customer/order">
                  Order Now
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm">
            <Card.Body className="text-center py-4">
              <FaHistory className="display-1 text-secondary mb-3" />
              <h4>Order History</h4>
              <p>View your past orders and their status</p>
              <div className="d-grid">
                <Button variant="secondary" as={Link} to="/customer/orders">
                  View Orders
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm">
            <Card.Body className="text-center py-4">
              <FaStar className="display-1 text-warning mb-3" />
              <h4>Provide Feedback</h4>
              <p>Rate your recent orders and help us improve</p>
              <div className="d-grid">
                <Button variant="warning" as={Link} to="/customer/feedback">
                  Give Feedback
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerDashboard;
