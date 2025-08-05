import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Modal, Badge } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import { FaSearch, FaEdit, FaTrash, FaFileCsv } from 'react-icons/fa';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { AuthContext } from '../context/AuthContext';

const CustomerList = () => {
  const { user, token } = useContext(AuthContext);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [searchLocation, setSearchLocation] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('view'); // 'view', 'edit'
  const [currentCustomer, setCurrentCustomer] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    location: '',
    age_range: ''
  });
  const [exportLoading, setExportLoading] = useState(false);

  // Fetch customers on component mount and when page changes
  useEffect(() => {
    fetchCustomers();
  }, [currentPage]);

  // Fetch customers from API
  const fetchCustomers = async (filters = {}) => {
    try {
      setLoading(true);
      
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', filters.page || currentPage);
      
      if (filters.name) params.append('name', filters.name);
      if (filters.phone) params.append('phone', filters.phone);
      if (filters.location) params.append('location', filters.location);
      if (filters.startDate) {
        const dateStr = filters.startDate.toISOString().split('T')[0];
        params.append('startDate', dateStr);
      }
      if (filters.endDate) {
        const dateStr = filters.endDate.toISOString().split('T')[0];
        params.append('endDate', dateStr);
      }
      
      const res = await axios.get(
        `http://localhost/district24/server/api_customers.php`,
        { headers }
      );
      
      if (res.data && res.data.success) {
        setCustomers(res.data.customers || []);
        setTotalPages(res.data.totalPages || 1);
      } else {
        toast.error('Failed to load customers');
        setCustomers([]);
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching customers:', err);
      toast.error('Failed to load customers. Please try again.');
      setError('Failed to load customers. Please try again.');
      setLoading(false);
    }
  };

  // Handle search/filter submission
  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page on new search
    fetchCustomers({
      page: 1,
      name: searchName,
      phone: searchPhone,
      location: searchLocation,
      startDate: startDate,
      endDate: endDate
    });
  };

  // Reset filters
  const handleReset = () => {
    setSearchName('');
    setSearchPhone('');
    setSearchLocation('');
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
    fetchCustomers({ page: 1 });
  };

  // Handle pagination
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // View customer details
  const handleViewCustomer = (customer) => {
    setCurrentCustomer(customer);
    setModalMode('view');
    setShowModal(true);
  };

  // Edit customer
  const handleEditCustomer = (customer) => {
    // Check if user is restaurant attendant and customer was not created by them
    if (user && user.role === 'restaurant attendant' && customer.created_by !== user.id) {
      toast.error('You do not have permission to edit this customer');
      return;
    }
    
    setCurrentCustomer(customer);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      email: customer.email || '',
      location: customer.location,
      age_range: customer.age_range
    });
    setModalMode('edit');
    setShowModal(true);
  };

  // Delete customer
  const handleDeleteCustomer = async (customerId) => {
    // Check if user is restaurant attendant and customer was not created by them
    const customer = customers.find(c => c.id === customerId);
    if (user && user.role === 'restaurant attendant' && customer && customer.created_by !== user.id) {
      toast.error('You do not have permission to delete this customer');
      return;
    }
    
    if (window.confirm('Are you sure you want to delete this customer?')) {
      try {
        // Set up request headers with authentication token
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        
        const res = await axios.delete(
          `http://localhost/district24/server/api_customers.php?id=${customerId}`,
          { headers }
        );
        
        if (res.data && res.data.success) {
          toast.success('Customer deleted successfully');
          fetchCustomers(); // Refresh the list
        } else {
          toast.error(res.data.msg || 'Failed to delete customer');
        }
      } catch (err) {
        console.error('Error deleting customer:', err);
        toast.error('Error deleting customer. Please try again.');
      }
    }
  };

  // Save edited customer
  const handleSaveCustomer = async () => {
    try {
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const res = await axios.put(
        `http://localhost/district24/server/api_customers.php`,
        {
          id: currentCustomer.id,
          ...formData
        },
        { headers }
      );
      
      if (res.data && res.data.success) {
        toast.success('Customer updated successfully');
        setShowModal(false);
        fetchCustomers(); // Refresh the list
      } else {
        toast.error(res.data.msg || 'Failed to update customer');
      }
    } catch (err) {
      console.error('Error updating customer:', err);
      toast.error('Error updating customer. Please try again.');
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

  // Handle form submission for editing customer
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Form validation
    if (!formData.name.trim()) {
      toast.error('Customer name is required');
      return;
    }
    
    if (!formData.phone.trim()) {
      toast.error('Phone number is required');
      return;
    }
    
    if (!formData.location.trim()) {
      toast.error('Location is required');
      return;
    }
    
    if (!formData.age_range) {
      toast.error('Age range is required');
      return;
    }
    
    handleSaveCustomer();
  };

  // Export to CSV
  const exportToCSV = async () => {
    try {
      setExportLoading(true);
      
      // Build query parameters for export (same as current filters but without pagination)
      const params = new URLSearchParams();
      if (searchName) params.append('name', searchName);
      if (searchPhone) params.append('phone', searchPhone);
      if (searchLocation) params.append('location', searchLocation);
      if (startDate) {
        const dateStr = startDate.toISOString().split('T')[0];
        params.append('startDate', dateStr);
      }
      if (endDate) {
        const dateStr = endDate.toISOString().split('T')[0];
        params.append('endDate', dateStr);
      }
      
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      // Request CSV export
      const res = await axios.get(
        `http://localhost/district24/server/api_customers.php?export=csv&${params.toString()}`,
        { headers, responseType: 'blob' }
      );
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `customers-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
      
      toast.success('Customer data exported successfully');
      setExportLoading(false);
    } catch (err) {
      console.error('Error exporting customer data:', err);
      toast.error('Failed to export customer data. Please try again.');
      setExportLoading(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  // Pagination component
  const Pagination = () => {
    const pages = [];
    
    // Previous button
    pages.push(
      <li key="prev" className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
        <button 
          className="page-link" 
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Previous
        </button>
      </li>
    );
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      pages.push(
        <li key={i} className={`page-item ${currentPage === i ? 'active' : ''}`}>
          <button 
            className="page-link" 
            onClick={() => handlePageChange(i)}
          >
            {i}
          </button>
        </li>
      );
    }
    
    // Next button
    pages.push(
      <li key="next" className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
        <button 
          className="page-link" 
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
      </li>
    );
    
    return (
      <nav aria-label="Customer list pagination">
        <ul className="pagination justify-content-center">
          {pages}
        </ul>
      </nav>
    );
  };

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">Customer Management</h1>
      
      {/* Search and Filter Section */}
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h3 className="mb-0">
              {user && user.role === 'restaurant attendant' ? 'My Customers' : 'All Customers'}
            </h3>
            <div className="d-flex">
              <Button 
                variant="success" 
                className="ms-2"
                onClick={exportToCSV}
                disabled={exportLoading}
              >
                {exportLoading ? (
                  <>Exporting...</>
                ) : (
                  <>
                    <FaFileCsv className="me-2" />
                    Export CSV
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          <Form onSubmit={handleSearch}>
            <Row>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Name</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="Search by name" 
                    value={searchName}
                    onChange={(e) => setSearchName(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Phone</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="Search by phone" 
                    value={searchPhone}
                    onChange={(e) => setSearchPhone(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Location</Form.Label>
                  <Form.Control 
                    type="text" 
                    placeholder="Search by location" 
                    value={searchLocation}
                    onChange={(e) => setSearchLocation(e.target.value)}
                  />
                </Form.Group>
              </Col>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Registration Date From</Form.Label>
                  <DatePicker
                    selected={startDate}
                    onChange={(date) => setStartDate(date)}
                    selectsStart
                    startDate={startDate}
                    endDate={endDate}
                    className="form-control"
                    placeholderText="From"
                    dateFormat="yyyy-MM-dd"
                    isClearable
                  />
                </Form.Group>
              </Col>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Registration Date To</Form.Label>
                  <DatePicker
                    selected={endDate}
                    onChange={(date) => setEndDate(date)}
                    selectsEnd
                    startDate={startDate}
                    endDate={endDate}
                    minDate={startDate}
                    className="form-control"
                    placeholderText="To"
                    dateFormat="yyyy-MM-dd"
                    isClearable
                  />
                </Form.Group>
              </Col>
              <Col md={6} className="d-flex align-items-end mb-3">
                <Button type="submit" variant="primary" className="me-2">
                  <FaSearch className="me-1" /> Search
                </Button>
                <Button variant="secondary" onClick={handleReset} className="me-2">
                  Reset
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
      
      {/* Customers Table */}
      <Card>
        <Card.Body>
          {loading ? (
            <div className="spinner-container">
              <div className="spinner"></div>
            </div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : (
            <div className="table-container">
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Location</th>
                    <th>Age Range</th>
                    <th>Registered</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.length > 0 ? (
                    customers.map((customer) => (
                      <tr key={customer.id}>
                        <td>#{customer.id}</td>
                        <td>{customer.name}</td>
                        <td>{customer.phone}</td>
                        <td>{customer.email || 'N/A'}</td>
                        <td>{customer.location}</td>
                        <td>{customer.age_range}</td>
                        <td>{formatDate(customer.created_at)}</td>
                        <td>
                          <Button 
                            variant="outline-info" 
                            size="sm" 
                            className="me-1"
                            onClick={() => handleViewCustomer(customer)}
                          >
                            View
                          </Button>
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            className="me-1"
                            onClick={() => handleEditCustomer(customer)}
                          >
                            <FaEdit />
                          </Button>
                          <Button 
                            variant="outline-danger" 
                            size="sm"
                            onClick={() => handleDeleteCustomer(customer.id)}
                          >
                            <FaTrash />
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="text-center">No customers found</td>
                    </tr>
                  )}
                </tbody>
              </Table>
              
              {/* Pagination */}
              {customers.length > 0 && <Pagination />}
            </div>
          )}
        </Card.Body>
      </Card>
      
      {/* Customer Details Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {modalMode === 'view' ? 'Customer Details' : 'Edit Customer'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {currentCustomer && (
            <Form onSubmit={handleSubmit}>
              <Row>
                <Col md={6} className="mb-3">
                  <Form.Group>
                    <Form.Label>Name</Form.Label>
                    <Form.Control
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      disabled={modalMode === 'view'}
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
                      value={formData.phone}
                      onChange={handleInputChange}
                      disabled={modalMode === 'view'}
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
                      value={formData.email}
                      onChange={handleInputChange}
                      disabled={modalMode === 'view'}
                    />
                  </Form.Group>
                </Col>
                <Col md={6} className="mb-3">
                  <Form.Group>
                    <Form.Label>Location</Form.Label>
                    <Form.Control
                      type="text"
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      disabled={modalMode === 'view'}
                      required
                    />
                  </Form.Group>
                </Col>
                <Col md={6} className="mb-3">
                  <Form.Group>
                    <Form.Label>Age Range</Form.Label>
                    <Form.Select
                      name="age_range"
                      value={formData.age_range}
                      onChange={handleInputChange}
                      disabled={modalMode === 'view'}
                      required
                    >
                      <option value="">Select Age Range</option>
                      <option value="Under 18">Under 18</option>
                      <option value="18-24">18-24</option>
                      <option value="25-34">25-34</option>
                      <option value="35-44">35-44</option>
                      <option value="45-54">45-54</option>
                      <option value="55-64">55-64</option>
                      <option value="65+">65+</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
                {modalMode === 'view' && (
                  <Col md={6} className="mb-3">
                    <Form.Group>
                      <Form.Label>Registration Date</Form.Label>
                      <Form.Control
                        type="text"
                        value={formatDate(currentCustomer.created_at)}
                        disabled
                      />
                    </Form.Group>
                  </Col>
                )}
              </Row>
              
              {modalMode === 'view' && currentCustomer.orders && currentCustomer.orders.length > 0 && (
                <>
                  <h5 className="mt-3 mb-3">Order History</h5>
                  <Table responsive bordered size="sm">
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Date</th>
                        <th>Status</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentCustomer.orders.map((order) => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
                          <td>{formatDate(order.order_time)}</td>
                          <td>
                            <Badge bg={
                              order.status === 'delivered' ? 'success' :
                              order.status === 'in_progress' ? 'warning' :
                              order.status === 'cancelled' ? 'danger' : 'info'
                            }>
                              {order.status.replace('_', ' ')}
                            </Badge>
                          </td>
                          <td>${order.total_amount?.toFixed(2) || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </>
              )}
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          {modalMode === 'edit' ? (
            <>
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setShowModal(false)}>
                Close
              </Button>
              <Button 
                variant="primary" 
                onClick={() => {
                  setModalMode('edit');
                }}
              >
                Edit Customer
              </Button>
            </>
          )}
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default CustomerList;
