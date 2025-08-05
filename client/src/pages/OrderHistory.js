import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FaSearch, FaFileCsv } from 'react-icons/fa';

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchName, setSearchName] = useState('');
  const [searchPhone, setSearchPhone] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  // Fetch orders on component mount and when page changes
  useEffect(() => {
    fetchOrders();
  }, [currentPage]);

  // Fetch orders from API
  const fetchOrders = async (filters = {}) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', filters.page || currentPage);
      
      if (filters.name) params.append('name', filters.name);
      if (filters.phone) params.append('phone', filters.phone);
      if (filters.status && filters.status !== 'all') params.append('status', filters.status);
      if (filters.startDate) {
        const dateStr = filters.startDate.toISOString().split('T')[0];
        params.append('startDate', dateStr);
      }
      if (filters.endDate) {
        const dateStr = filters.endDate.toISOString().split('T')[0];
        params.append('endDate', dateStr);
      }
      
      const res = await axios.get(`/api/orders?${params.toString()}`);
      
      if (res.data && res.data.success) {
        setOrders(res.data.orders);
        setTotalPages(res.data.totalPages || 1);
        setError(null);
      } else {
        setError('Failed to load order history. Please try again.');
        setOrders([]);
      }
      setLoading(false);
    } catch (err) {
      console.error('Error fetching order history:', err);
      setError('Failed to load order history. Please try again.');
      setOrders([]);
      setLoading(false);
    }
  };

  // Handle search/filter submission
  const handleSearch = (e) => {
    e.preventDefault();
    setCurrentPage(1); // Reset to first page on new search
    fetchOrders({
      page: 1,
      name: searchName,
      phone: searchPhone,
      status: filterStatus,
      startDate: startDate,
      endDate: endDate
    });
  };

  // Reset filters
  const handleReset = () => {
    setSearchName('');
    setSearchPhone('');
    setFilterStatus('all');
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
    fetchOrders({ page: 1 });
  };

  // Handle pagination
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // View order details
  const viewOrderDetails = (order) => {
    setSelectedOrder(order);
    setShowOrderDetails(true);
  };

  // Export to CSV
  const exportToCSV = async () => {
    try {
      setExportLoading(true);
      
      // Build query parameters for export (same as current filters but without pagination)
      const params = new URLSearchParams();
      params.append('export', 'true'); // Add export parameter
      if (searchName) params.append('name', searchName);
      if (searchPhone) params.append('phone', searchPhone);
      if (filterStatus && filterStatus !== 'all') params.append('status', filterStatus);
      if (startDate) {
        const dateStr = startDate.toISOString().split('T')[0];
        params.append('startDate', dateStr);
      }
      if (endDate) {
        const dateStr = endDate.toISOString().split('T')[0];
        params.append('endDate', dateStr);
      }
      
      // Request CSV export
      const res = await axios.get(`/api/orders?${params.toString()}`, {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `order-history-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
      
      toast.success('Order history exported successfully');
      setExportLoading(false);
    } catch (err) {
      console.error('Error exporting order history:', err);
      toast.error('Failed to export order history. Please try again.');
      setExportLoading(false);
    }
  };

  // Format date for display
  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  // Calculate time difference in minutes
  const calculateTimeDiff = (start, end) => {
    if (!start || !end) return 'N/A';
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    return Math.round((endTime - startTime) / (1000 * 60));
  };

  // Get badge color based on status
  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return 'info';
      case 'in_progress':
        return 'warning';
      case 'delivered':
        return 'success';
      case 'cancelled':
        return 'danger';
      default:
        return 'secondary';
    }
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
      <nav aria-label="Order history pagination">
        <ul className="pagination justify-content-center">
          {pages}
        </ul>
      </nav>
    );
  };

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">Order History</h1>
      
      {/* Search and Filter Section */}
      <Card className="mb-4">
        <Card.Body>
          <Form onSubmit={handleSearch}>
            <Row>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Customer Name</Form.Label>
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
                  <Form.Label>Phone Number</Form.Label>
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
                  <Form.Label>Status</Form.Label>
                  <Form.Select 
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3} className="mb-3">
                <Form.Group>
                  <Form.Label>Start Date</Form.Label>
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
                  <Form.Label>End Date</Form.Label>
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
                <Button 
                  variant="success" 
                  onClick={exportToCSV} 
                  disabled={exportLoading || orders.length === 0}
                >
                  <FaFileCsv className="me-1" /> {exportLoading ? 'Exporting...' : 'Export to CSV'}
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>
      
      {/* Orders Table */}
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
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Order Time</th>
                    <th>Delivery Time</th>
                    <th>Duration (mins)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length > 0 ? (
                    orders.map((order) => (
                      <tr key={order.id}>
                        <td>#{order.id}</td>
                        <td>{order.customer_name}</td>
                        <td>{order.customer_phone}</td>
                        <td>{formatDateTime(order.order_time)}</td>
                        <td>{formatDateTime(order.delivery_time)}</td>
                        <td>
                          {calculateTimeDiff(order.order_time, order.delivery_time)}
                        </td>
                        <td>
                          <Badge bg={getStatusBadge(order.status)}>
                            {order.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td>
                          <Button 
                            size="sm" 
                            variant="info"
                            onClick={() => viewOrderDetails(order)}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="8" className="text-center">No orders found</td>
                    </tr>
                  )}
                </tbody>
              </Table>
              
              {/* Pagination */}
              {orders.length > 0 && <Pagination />}
            </div>
          )}
        </Card.Body>
      </Card>
      
      {/* Order Details Modal */}
      <Modal
        show={showOrderDetails}
        onHide={() => setShowOrderDetails(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>Order Details #{selectedOrder?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedOrder && (
            <>
              <Row className="mb-3">
                <Col md={6}>
                  <h5>Customer Information</h5>
                  <p><strong>Name:</strong> {selectedOrder.customer_name}</p>
                  <p><strong>Phone:</strong> {selectedOrder.customer_phone}</p>
                  <p><strong>Location:</strong> {selectedOrder.customer_location}</p>
                  <p><strong>Email:</strong> {selectedOrder.customer_email || 'N/A'}</p>
                  <p><strong>Age Range:</strong> {selectedOrder.customer_age_range}</p>
                </Col>
                <Col md={6}>
                  <h5>Order Information</h5>
                  <p><strong>Order Time:</strong> {formatDateTime(selectedOrder.order_time)}</p>
                  <p><strong>Delivery Time:</strong> {formatDateTime(selectedOrder.delivery_time)}</p>
                  <p><strong>Duration:</strong> {calculateTimeDiff(selectedOrder.order_time, selectedOrder.delivery_time)} minutes</p>
                  <p>
                    <strong>Status:</strong>{' '}
                    <Badge bg={getStatusBadge(selectedOrder.status)}>
                      {selectedOrder.status.replace('_', ' ')}
                    </Badge>
                  </p>
                  <p><strong>Total Amount:</strong> ${selectedOrder.total_amount?.toFixed(2) || 'N/A'}</p>
                </Col>
              </Row>
              
              <h5>Order Items</h5>
              {selectedOrder.items && selectedOrder.items.length > 0 ? (
                <Table responsive bordered size="sm">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Item</th>
                      <th>Quantity</th>
                      <th>Price</th>
                      <th>Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedOrder.items.map((item, index) => (
                      <tr key={index}>
                        <td>{index + 1}</td>
                        <td>{item.name}</td>
                        <td>{item.quantity}</td>
                        <td>${item.price?.toFixed(2)}</td>
                        <td>${(item.quantity * item.price)?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <p>No item details available</p>
              )}
              
              {selectedOrder.notes && (
                <>
                  <h5>Notes</h5>
                  <p>{selectedOrder.notes}</p>
                </>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowOrderDetails(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default OrderHistory;
