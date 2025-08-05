import React, { useState, useEffect, useContext } from 'react';
import { Container, Row, Col, Table, Button, Card, Badge, Spinner, Form, Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import './pending-orders.css';

const PendingOrders = () => {
  const { user, token } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [filterStatus, setFilterStatus] = useState('pending');

  // Status options for dropdown
  const statusOptions = [
    { value: 'pending', label: 'Pending' },
    { value: 'preparing', label: 'Preparing' },
    { value: 'ready', label: 'Ready' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  // Status badge colors
  const statusColors = {
    'pending': 'warning',
    'preparing': 'info',
    'ready': 'primary',
    'delivered': 'success',
    'cancelled': 'danger'
  };

  // Fetch orders on component mount and when filter changes
  useEffect(() => {
    fetchOrders();
  }, [filterStatus]);

  // Function to fetch orders from API
  const fetchOrders = async () => {
    setLoading(true);
    try {
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const response = await axios.get(
        `http://localhost/district24/server/api_orders.php?status=${filterStatus}`,
        { headers }
      );
      
      if (response.data && response.data.success) {
        setOrders(response.data.orders || []);
      } else {
        toast.error('Failed to fetch orders');
        setOrders([]);
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Error fetching orders. Please try again.');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Function to handle order selection for viewing details
  const handleViewOrder = async (orderId) => {
    try {
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      // Get order details
      const orderResponse = await axios.get(
        `http://localhost/district24/server/api_orders.php?id=${orderId}`,
        { headers }
      );
      
      if (orderResponse.data && orderResponse.data.success) {
        setSelectedOrder(orderResponse.data.order);
        setNewStatus(orderResponse.data.order.status);
        setShowOrderModal(true);
      } else {
        toast.error('Failed to fetch order details');
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      toast.error('Error fetching order details. Please try again.');
    }
  };

  // Function to update order status
  const updateOrderStatus = async () => {
    if (!selectedOrder || !newStatus) return;
    
    setUpdatingStatus(true);
    try {
      // Set up request headers with authentication token
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      const response = await axios.put(
        'http://localhost/district24/server/api_orders.php', 
        {
          id: selectedOrder.id,
          status: newStatus
        },
        { headers }
      );
      
      if (response.data && response.data.success) {
        toast.success(`Order status updated to ${newStatus}`);
        setShowOrderModal(false);
        fetchOrders(); // Refresh orders list
      } else {
        toast.error(response.data.msg || 'Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Error updating order status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Calculate fulfillment time (from order creation to delivery)
  const calculateFulfillmentTime = (order) => {
    if (order.status !== 'delivered') return 'Not delivered yet';
    
    const createdAt = new Date(order.created_at);
    const updatedAt = new Date(order.updated_at);
    
    // Calculate time difference in milliseconds
    const timeDiff = updatedAt - createdAt;
    
    // Convert to minutes
    const minutes = Math.floor(timeDiff / (1000 * 60));
    
    if (minutes < 60) {
      return `${minutes} minutes`;
    } else {
      const hours = Math.floor(minutes / 60);
      const remainingMinutes = minutes % 60;
      return `${hours} hour${hours > 1 ? 's' : ''} ${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}`;
    }
  };

  return (
    <Container className="pending-orders py-4">
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h3 className="mb-0">
              {user && user.role === 'restaurant attendant' ? 'My Pending Orders' : 'All Pending Orders'}
            </h3>
            <div className="d-flex align-items-center">
              <Form.Group className="mb-0 me-2">
                <Form.Select 
                  value={filterStatus} 
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="form-select-sm"
                >
                  <option value="all">All Orders</option>
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label} Orders
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Button 
                variant="outline-primary" 
                size="sm" 
                onClick={() => fetchOrders()}
              >
                Refresh
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2">Loading orders...</p>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-5">
              <p className="mb-0">No {filterStatus !== 'all' ? filterStatus : ''} orders found.</p>
            </div>
          ) : (
            <Table responsive hover>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Fulfillment Time</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id}>
                    <td>{order.order_number}</td>
                    <td>{order.customer_name}</td>
                    <td>{new Date(order.created_at).toLocaleString()}</td>
                    <td>{order.item_count || '-'}</td>
                    <td>₵{parseFloat(order.total_amount).toFixed(2)}</td>
                    <td>
                      <Badge bg={statusColors[order.status] || 'secondary'}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                    </td>
                    <td>{calculateFulfillmentTime(order)}</td>
                    <td>
                      <Button 
                        variant="outline-primary" 
                        size="sm"
                        onClick={() => handleViewOrder(order.id)}
                      >
                        View & Update
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Order Details Modal */}
      <Modal show={showOrderModal} onHide={() => setShowOrderModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Order #{selectedOrder?.order_number}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedOrder && (
            <>
              <Row className="mb-3">
                <Col md={6}>
                  <p><strong>Customer:</strong> {selectedOrder.customer_name}</p>
                  <p><strong>Phone:</strong> {selectedOrder.customer_phone}</p>
                  <p><strong>Order Date:</strong> {new Date(selectedOrder.created_at).toLocaleString()}</p>
                </Col>
                <Col md={6}>
                  <p><strong>Status:</strong> 
                    <Badge bg={statusColors[selectedOrder.status] || 'secondary'} className="ms-2">
                      {selectedOrder.status.charAt(0).toUpperCase() + selectedOrder.status.slice(1)}
                    </Badge>
                  </p>
                  <p><strong>Total Amount:</strong> ₵{parseFloat(selectedOrder.total_amount).toFixed(2)}</p>
                  <p><strong>Fulfillment Time:</strong> {calculateFulfillmentTime(selectedOrder)}</p>
                </Col>
              </Row>

              <h5>Order Items</h5>
              <Table responsive bordered size="sm" className="mb-4">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items && selectedOrder.items.map((item, index) => (
                    <tr key={index}>
                      <td>{item.item_name}</td>
                      <td>{item.quantity}</td>
                      <td>₵{parseFloat(item.price).toFixed(2)}</td>
                      <td>{item.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {selectedOrder.notes && (
                <div className="mb-3">
                  <h5>Order Notes</h5>
                  <p>{selectedOrder.notes}</p>
                </div>
              )}

              <h5>Update Status</h5>
              <Form.Group className="mb-3">
                <Form.Select 
                  value={newStatus} 
                  onChange={(e) => setNewStatus(e.target.value)}
                >
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowOrderModal(false)}>
            Close
          </Button>
          <Button 
            variant="primary" 
            onClick={updateOrderStatus}
            disabled={updatingStatus || newStatus === selectedOrder?.status}
          >
            {updatingStatus ? (
              <>
                <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                Updating...
              </>
            ) : (
              'Update Status'
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default PendingOrders;
