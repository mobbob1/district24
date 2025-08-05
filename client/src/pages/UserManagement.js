import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Modal, Badge, Alert } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { FaEdit, FaTrash, FaUserPlus, FaKey } from 'react-icons/fa';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';

const UserManagement = () => {
  const { user } = useContext(AuthContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add', 'edit', 'resetPassword'
  const [currentUser, setCurrentUser] = useState(null);
  const [formData, setFormData] = useState({
    username: '',
    full_name: '',
    email: '',
    phone: '',
    role: 'attendant',
    password: '',
    confirm_password: ''
  });
  
  // Check if current user is admin
  const isAdmin = user && user.role === 'admin';

  // Fetch users on component mount
  useEffect(() => {
    if (isAdmin) {
      fetchUsers();
    } else {
      setError('You do not have permission to access this page.');
      setLoading(false);
    }
  }, [isAdmin]);

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const users = await api.users.getAll();
      setUsers(users);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
      setLoading(false);
    }
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  // Open modal for adding a new user
  const handleAddUser = () => {
    setModalMode('add');
    setCurrentUser(null);
    setFormData({
      username: '',
      full_name: '',
      email: '',
      phone: '',
      role: 'attendant',
      password: '',
      confirm_password: ''
    });
    setShowModal(true);
  };

  // Open modal for editing a user
  const handleEditUser = (user) => {
    setModalMode('edit');
    setCurrentUser(user);
    setFormData({
      username: user.username,
      full_name: user.full_name || '',
      email: user.email || '',
      phone: user.phone || '',
      role: user.role || 'attendant',
      password: '',
      confirm_password: ''
    });
    setShowModal(true);
  };

  // Open modal for resetting a user's password
  const handleResetPassword = (user) => {
    setModalMode('resetPassword');
    setCurrentUser(user);
    setFormData({
      ...formData,
      password: '',
      confirm_password: ''
    });
    setShowModal(true);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Form validation
    if (modalMode === 'add' || modalMode === 'resetPassword') {
      if (!formData.password) {
        toast.error('Password is required');
        return;
      }
      
      if (formData.password.length < 8) {
        toast.error('Password must be at least 8 characters long');
        return;
      }
      
      if (formData.password !== formData.confirm_password) {
        toast.error('Passwords do not match');
        return;
      }
    }
    
    if (modalMode === 'add') {
      if (!formData.username.trim()) {
        toast.error('Username is required');
        return;
      }
      
      if (!formData.full_name.trim()) {
        toast.error('Full name is required');
        return;
      }
      
      if (!formData.email.trim()) {
        toast.error('Email is required');
        return;
      }
      
      // Email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        toast.error('Please enter a valid email address');
        return;
      }
    }
    
    try {
      setLoading(true);
      
      if (modalMode === 'add') {
        await api.users.create(formData);
        toast.success('User created successfully');
      } else if (modalMode === 'edit') {
        const updateData = {
          full_name: formData.full_name,
          email: formData.email,
          phone: formData.phone,
          role: formData.role
        };
        
        await api.users.update(currentUser.id, updateData);
        toast.success('User updated successfully');
      } else if (modalMode === 'resetPassword') {
        await api.users.resetPassword(currentUser.id, {
          password: formData.password
        });
        toast.success('Password reset successfully');
      }
      
      // Refresh user list
      fetchUsers();
      
      // Close modal
      setShowModal(false);
      setLoading(false);
    } catch (err) {
      console.error('Error:', err);
      toast.error(err.response?.data?.message || 'An error occurred. Please try again.');
      setLoading(false);
    }
  };

  // Handle user deletion
  const handleDeleteUser = async (userId) => {
    // Don't allow deleting yourself
    if (userId === user.id) {
      toast.error('You cannot delete your own account');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        setLoading(true);
        await api.users.delete(userId);
        
        // Update local state
        setUsers(users.filter(user => user.id !== userId));
        
        toast.success('User deleted successfully');
        setLoading(false);
      } catch (err) {
        console.error('Error deleting user:', err);
        toast.error('Failed to delete user. Please try again.');
        setLoading(false);
      }
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  // Get badge variant based on role
  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case 'admin':
        return 'danger';
      case 'attendant':
        return 'primary';
      default:
        return 'secondary';
    }
  };

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">User Management</h1>
      
      {error ? (
        <Alert variant="danger">{error}</Alert>
      ) : (
        <>
          <Card className="mb-4">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Users</h5>
                <Button 
                  variant="primary" 
                  onClick={handleAddUser}
                  disabled={!isAdmin}
                >
                  <FaUserPlus className="me-2" /> Add New User
                </Button>
              </div>
            </Card.Body>
          </Card>
          
          <Card>
            <Card.Body>
              {loading ? (
                <div className="spinner-container">
                  <div className="spinner"></div>
                </div>
              ) : (
                <div className="table-container">
                  <Table responsive hover>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Username</th>
                        <th>Full Name</th>
                        <th>Email</th>
                        <th>Phone</th>
                        <th>Role</th>
                        <th>Created</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.length > 0 ? (
                        users.map((user) => (
                          <tr key={user.id}>
                            <td>#{user.id}</td>
                            <td>{user.username}</td>
                            <td>{user.full_name || 'N/A'}</td>
                            <td>{user.email || 'N/A'}</td>
                            <td>{user.phone || 'N/A'}</td>
                            <td>
                              <Badge bg={getRoleBadgeVariant(user.role)}>
                                {user.role}
                              </Badge>
                            </td>
                            <td>{formatDate(user.created_at)}</td>
                            <td>
                              <Button 
                                variant="outline-primary" 
                                size="sm" 
                                className="me-1"
                                onClick={() => handleEditUser(user)}
                                disabled={!isAdmin}
                              >
                                <FaEdit />
                              </Button>
                              <Button 
                                variant="outline-warning" 
                                size="sm" 
                                className="me-1"
                                onClick={() => handleResetPassword(user)}
                                disabled={!isAdmin}
                              >
                                <FaKey />
                              </Button>
                              <Button 
                                variant="outline-danger" 
                                size="sm"
                                onClick={() => handleDeleteUser(user.id)}
                                disabled={!isAdmin || user.id === user?.id}
                              >
                                <FaTrash />
                              </Button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="8" className="text-center">No users found</td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              )}
            </Card.Body>
          </Card>
          
          {/* User Modal */}
          <Modal
            show={showModal}
            onHide={() => setShowModal(false)}
            size="lg"
            centered
          >
            <Modal.Header closeButton>
              <Modal.Title>
                {modalMode === 'add' ? 'Add New User' : 
                 modalMode === 'edit' ? 'Edit User' : 'Reset Password'}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <Form onSubmit={handleSubmit}>
                {modalMode !== 'resetPassword' && (
                  <>
                    <Row>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Username</Form.Label>
                          <Form.Control
                            type="text"
                            name="username"
                            value={formData.username}
                            onChange={handleInputChange}
                            disabled={modalMode === 'edit'} // Can't change username once created
                            required={modalMode === 'add'}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Full Name</Form.Label>
                          <Form.Control
                            type="text"
                            name="full_name"
                            value={formData.full_name}
                            onChange={handleInputChange}
                            required={modalMode === 'add'}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Email</Form.Label>
                          <Form.Control
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            required={modalMode === 'add'}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Phone</Form.Label>
                          <Form.Control
                            type="text"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6} className="mb-3">
                        <Form.Group>
                          <Form.Label>Role</Form.Label>
                          <Form.Select
                            name="role"
                            value={formData.role}
                            onChange={handleInputChange}
                            required
                          >
                            <option value="admin">Admin</option>
                            <option value="attendant">Attendant</option>
                          </Form.Select>
                        </Form.Group>
                      </Col>
                    </Row>
                  </>
                )}
                
                {(modalMode === 'add' || modalMode === 'resetPassword') && (
                  <Row>
                    <Col md={6} className="mb-3">
                      <Form.Group>
                        <Form.Label>
                          {modalMode === 'resetPassword' ? 'New Password' : 'Password'}
                        </Form.Label>
                        <Form.Control
                          type="password"
                          name="password"
                          value={formData.password}
                          onChange={handleInputChange}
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
                        <Form.Label>Confirm Password</Form.Label>
                        <Form.Control
                          type="password"
                          name="confirm_password"
                          value={formData.confirm_password}
                          onChange={handleInputChange}
                          required
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                )}
              </Form>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Saving...' : 
                 modalMode === 'add' ? 'Create User' : 
                 modalMode === 'edit' ? 'Update User' : 'Reset Password'}
              </Button>
            </Modal.Footer>
          </Modal>
        </>
      )}
    </Container>
  );
};

export default UserManagement;
