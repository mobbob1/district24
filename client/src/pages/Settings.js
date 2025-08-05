import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Tabs, Tab } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

const Settings = () => {
  const { user, setUser } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile form state
  const [profileData, setProfileData] = useState({
    full_name: '',
    email: '',
    phone: ''
  });
  
  // Password form state
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    new_password: '',
    confirm_password: ''
  });
  
  // Notification preferences state
  const [notificationPrefs, setNotificationPrefs] = useState({
    email_notifications: false,
    sms_notifications: false,
    order_updates: false,
    promotional_messages: false
  });

  // Load user profile data
  useEffect(() => {
    if (user) {
      fetchUserProfile();
      fetchNotificationPreferences();
    }
  }, [user]);

  // Fetch user profile data
  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/users/profile');
      
      setProfileData({
        full_name: res.data.full_name || '',
        email: res.data.email || '',
        phone: res.data.phone || ''
      });
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching user profile:', err);
      setError('Failed to load user profile. Please try again.');
      setLoading(false);
    }
  };

  // Fetch notification preferences
  const fetchNotificationPreferences = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/users/notification-preferences');
      
      setNotificationPrefs({
        email_notifications: res.data.email_notifications || false,
        sms_notifications: res.data.sms_notifications || false,
        order_updates: res.data.order_updates || false,
        promotional_messages: res.data.promotional_messages || false
      });
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching notification preferences:', err);
      // Don't show error for this, just use defaults
      setLoading(false);
    }
  };

  // Handle profile form input changes
  const handleProfileInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData({
      ...profileData,
      [name]: value
    });
  };

  // Handle password form input changes
  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value
    });
  };

  // Handle notification preference changes
  const handleNotificationChange = (e) => {
    const { name, checked } = e.target;
    setNotificationPrefs({
      ...notificationPrefs,
      [name]: checked
    });
  };

  // Handle profile form submission
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Form validation
    if (!profileData.full_name.trim()) {
      setError('Full name is required');
      return;
    }
    
    if (!profileData.email.trim()) {
      setError('Email is required');
      return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(profileData.email)) {
      setError('Please enter a valid email address');
      return;
    }
    
    try {
      setLoading(true);
      
      const res = await axios.put('/api/users/profile', profileData);
      
      // Update user context if needed
      if (setUser) {
        setUser({
          ...user,
          full_name: profileData.full_name
        });
      }
      
      setSuccess('Profile updated successfully');
      setLoading(false);
      toast.success('Profile updated successfully');
    } catch (err) {
      console.error('Error updating profile:', err);
      setError(err.response?.data?.message || 'Failed to update profile. Please try again.');
      setLoading(false);
    }
  };

  // Handle password form submission
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    // Form validation
    if (!passwordData.current_password) {
      setError('Current password is required');
      return;
    }
    
    if (!passwordData.new_password) {
      setError('New password is required');
      return;
    }
    
    if (passwordData.new_password.length < 8) {
      setError('New password must be at least 8 characters long');
      return;
    }
    
    if (passwordData.new_password !== passwordData.confirm_password) {
      setError('New password and confirm password do not match');
      return;
    }
    
    try {
      setLoading(true);
      
      await axios.put('/api/users/change-password', {
        current_password: passwordData.current_password,
        new_password: passwordData.new_password
      });
      
      // Clear password fields
      setPasswordData({
        current_password: '',
        new_password: '',
        confirm_password: ''
      });
      
      setSuccess('Password changed successfully');
      setLoading(false);
      toast.success('Password changed successfully');
    } catch (err) {
      console.error('Error changing password:', err);
      setError(err.response?.data?.message || 'Failed to change password. Please try again.');
      setLoading(false);
    }
  };

  // Handle notification preferences submission
  const handleNotificationSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    
    try {
      setLoading(true);
      
      await axios.put('/api/users/notification-preferences', notificationPrefs);
      
      setSuccess('Notification preferences updated successfully');
      setLoading(false);
      toast.success('Notification preferences updated successfully');
    } catch (err) {
      console.error('Error updating notification preferences:', err);
      setError(err.response?.data?.message || 'Failed to update notification preferences. Please try again.');
      setLoading(false);
    }
  };

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">Settings</h1>
      
      <Row>
        <Col lg={10} xl={8}>
          <Card>
            <Card.Body>
              <Tabs
                activeKey={activeTab}
                onSelect={(k) => setActiveTab(k)}
                className="mb-4"
              >
                <Tab eventKey="profile" title="Profile">
                  {error && <Alert variant="danger">{error}</Alert>}
                  {success && <Alert variant="success">{success}</Alert>}
                  
                  <Form onSubmit={handleProfileSubmit}>
                    <Row>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Full Name</Form.Label>
                          <Form.Control
                            type="text"
                            name="full_name"
                            value={profileData.full_name}
                            onChange={handleProfileInputChange}
                            required
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Email</Form.Label>
                          <Form.Control
                            type="email"
                            name="email"
                            value={profileData.email}
                            onChange={handleProfileInputChange}
                            required
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Phone</Form.Label>
                          <Form.Control
                            type="text"
                            name="phone"
                            value={profileData.phone}
                            onChange={handleProfileInputChange}
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                    <Button 
                      type="submit" 
                      variant="primary" 
                      disabled={loading}
                    >
                      {loading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Form>
                </Tab>
                
                <Tab eventKey="password" title="Change Password">
                  {error && <Alert variant="danger">{error}</Alert>}
                  {success && <Alert variant="success">{success}</Alert>}
                  
                  <Form onSubmit={handlePasswordSubmit}>
                    <Row>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Current Password</Form.Label>
                          <Form.Control
                            type="password"
                            name="current_password"
                            value={passwordData.current_password}
                            onChange={handlePasswordInputChange}
                            required
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>New Password</Form.Label>
                          <Form.Control
                            type="password"
                            name="new_password"
                            value={passwordData.new_password}
                            onChange={handlePasswordInputChange}
                            required
                            minLength={8}
                          />
                          <Form.Text className="text-muted">
                            Password must be at least 8 characters long
                          </Form.Text>
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Confirm New Password</Form.Label>
                          <Form.Control
                            type="password"
                            name="confirm_password"
                            value={passwordData.confirm_password}
                            onChange={handlePasswordInputChange}
                            required
                          />
                        </Form.Group>
                      </Col>
                    </Row>
                    <Button 
                      type="submit" 
                      variant="primary" 
                      disabled={loading}
                    >
                      {loading ? 'Changing Password...' : 'Change Password'}
                    </Button>
                  </Form>
                </Tab>
                
                <Tab eventKey="notifications" title="Notifications">
                  {error && <Alert variant="danger">{error}</Alert>}
                  {success && <Alert variant="success">{success}</Alert>}
                  
                  <Form onSubmit={handleNotificationSubmit}>
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="email_notifications"
                        name="email_notifications"
                        label="Receive email notifications"
                        checked={notificationPrefs.email_notifications}
                        onChange={handleNotificationChange}
                      />
                    </Form.Group>
                    
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="sms_notifications"
                        name="sms_notifications"
                        label="Receive SMS notifications"
                        checked={notificationPrefs.sms_notifications}
                        onChange={handleNotificationChange}
                      />
                    </Form.Group>
                    
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="order_updates"
                        name="order_updates"
                        label="Receive order status updates"
                        checked={notificationPrefs.order_updates}
                        onChange={handleNotificationChange}
                      />
                    </Form.Group>
                    
                    <Form.Group className="mb-3">
                      <Form.Check
                        type="checkbox"
                        id="promotional_messages"
                        name="promotional_messages"
                        label="Receive promotional messages and offers"
                        checked={notificationPrefs.promotional_messages}
                        onChange={handleNotificationChange}
                      />
                    </Form.Group>
                    
                    <Button 
                      type="submit" 
                      variant="primary" 
                      disabled={loading}
                    >
                      {loading ? 'Saving...' : 'Save Preferences'}
                    </Button>
                  </Form>
                </Tab>
              </Tabs>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default Settings;
