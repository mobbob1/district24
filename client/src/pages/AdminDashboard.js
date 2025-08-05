import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Badge, Button, Modal, Form, Spinner, ListGroup } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import '../pages/order-tracking.css';

const AdminDashboard = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [newStatus, setNewStatus] = useState('');

  const statusColors = {
    'pending': 'warning',
    'preparing': 'info',
    'ready': 'primary',
    'delivered': 'success',
    'cancelled': 'danger'
  };

  // Fetch all orders
  useEffect(() => {
    fetchOrders();
  }, [statusFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let url = 'http://localhost/district24/server/api_orders.php';
      if (statusFilter !== 'all') {
        url += `?status=${statusFilter}`;
      }
      
      const response = await axios.get(url);
      
      if (response.data && response.data.success) {
        setOrders(response.data.orders || []);
      } else {
        toast.error('Failed to fetch orders');
      }
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Error loading orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = async (order) => {
    setSelectedOrder(order);
    
    try {
      const response = await axios.get(`http://localhost/district24/server/api_orders.php?order_id=${order.id}&items=true`);
      
      if (response.data && response.data.success) {
        setOrderItems(response.data.items || []);
        setShowModal(true);
        setNewStatus(order.status);
      } else {
        toast.error('Failed to fetch order details');
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
      toast.error('Error loading order details. Please try again.');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedOrder || !newStatus) return;
    
    setUpdatingStatus(true);
    
    try {
      const response = await axios.put(`http://localhost/district24/server/api_orders.php`, {
        order_id: selectedOrder.id,
        status: newStatus
      });
      
      if (response.data && response.data.success) {
        toast.success(`Order status updated to ${newStatus}`);
        setShowModal(false);
        
        // Update order in the list
        setOrders(orders.map(order => 
          order.id === selectedOrder.id ? { ...order, status: newStatus } : order
        ));
        
        setSelectedOrder(null);
        setOrderItems([]);
      } else {
        toast.error('Failed to update order status');
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      toast.error('Error updating order status. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    
    if (!window.confirm('Are you sure you want to cancel this order?')) {
      return;
    }
    
    setUpdatingStatus(true);
    
    try {
      const response = await axios.put(`http://localhost/district24/server/api_orders.php`, {
        order_id: selectedOrder.id,
        status: 'cancelled'
      });
      
      if (response.data && response.data.success) {
        toast.success('Order has been cancelled');
        setShowModal(false);
        
        // Update order in the list
        setOrders(orders.map(order => 
          order.id === selectedOrder.id ? { ...order, status: 'cancelled' } : order
        ));
        
        setSelectedOrder(null);
        setOrderItems([]);
      } else {
        toast.error('Failed to cancel order');
      }
    } catch (error) {
      console.error('Error cancelling order:', error);
      toast.error('Error cancelling order. Please try again.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  const calculateTotal = (items) => {
    return items.reduce((total, item) => total + (parseFloat(item.price) * item.quantity), 0).toFixed(2);
  };

  return (
    <Container fluid className="admin-dashboard py-4">
      <h2 className="mb-4">Order Management Dashboard</h2>
      
      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Header className="bg-primary text-white">
              <Row className="align-items-center">
                <Col>
                  <h3 className="h5 mb-0">Orders</h3>
                </Col>
                <Col xs="auto">
                  <Form.Select 
                    size="sm" 
                    value={statusFilter} 
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="all">All Orders</option>
                    <option value="pending">Pending</option>
                    <option value="preparing">Preparing</option>
                    <option value="ready">Ready</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </Form.Select>
                </Col>
                <Col xs="auto">
                  <Button 
                    size="sm" 
                    variant="light" 
                    onClick={() => fetchOrders()}
                  >
                    Refresh
                  </Button>
                </Col>
              </Row>
            </Card.Header>
            <Card.Body>
              {loading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2">Loading orders...</p>
                </div>
              ) : orders.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-muted">No orders found</p>
                </div>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Date</th>
                      <th>Customer</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map(order => (
                      <tr key={order.id} onClick={() => handleViewOrder(order)}>
                        <td>{order.order_number}</td>
                        <td>{formatDate(order.created_at)}</td>
                        <td>{order.customer_name || 'N/A'}</td>
                        <td>${parseFloat(order.total_amount).toFixed(2)}</td>
                        <td>
                          <Badge bg={statusColors[order.status] || 'secondary'}>
                            {order.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td>
                          <Button 
                            size="sm" 
                            variant="outline-primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewOrder(order);
                            }}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Order Details Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            Order #{selectedOrder?.order_number}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedOrder && (
            <>
              <Row className="mb-3">
                <Col sm={6}>
                  <p><strong>Order Date:</strong> {formatDate(selectedOrder.created_at)}</p>
                  <p><strong>Customer:</strong> {selectedOrder.customer_name || 'N/A'}</p>
                  <p><strong>Phone:</strong> {selectedOrder.customer_phone || 'N/A'}</p>
                </Col>
                <Col sm={6}>
                  <p><strong>Current Status:</strong> 
                    <Badge bg={statusColors[selectedOrder.status] || 'secondary'} className="ms-2">
                      {selectedOrder.status.toUpperCase()}
                    </Badge>
                  </p>
                  <p><strong>Total Amount:</strong> ${parseFloat(selectedOrder.total_amount).toFixed(2)}</p>
                </Col>
              </Row>

              <h5>Order Items</h5>
              <ListGroup className="mb-3">
                {orderItems.map((item) => (
                  <ListGroup.Item key={item.id} className="d-flex justify-content-between align-items-center">
                    <div>
                      <strong>{item.menu_item_name}</strong>
                      {item.notes && <div><small className="text-muted">{item.notes}</small></div>}
                    </div>
                    <div>
                      <span className="me-3">x{item.quantity}</span>
                      <span>${parseFloat(item.price).toFixed(2)}</span>
                    </div>
                  </ListGroup.Item>
                ))}
              </ListGroup>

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
                  disabled={selectedOrder.status === 'cancelled' || selectedOrder.status === 'delivered'}
                >
                  <option value="pending">Pending</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="delivered">Delivered</option>
                </Form.Select>
              </Form.Group>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button 
            variant="danger" 
            onClick={handleCancelOrder}
            disabled={updatingStatus || selectedOrder?.status === 'cancelled' || selectedOrder?.status === 'delivered'}
          >
            Cancel Order
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => setShowModal(false)}
          >
            Close
          </Button>
          <Button 
            variant="primary" 
            onClick={handleUpdateStatus}
            disabled={updatingStatus || selectedOrder?.status === 'cancelled' || selectedOrder?.status === 'delivered' || selectedOrder?.status === newStatus}
          >
            {updatingStatus ? (
              <>
                <Spinner
                  as="span"
                  animation="border"
                  size="sm"
                  role="status"
                  aria-hidden="true"
                  className="me-2"
                />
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

export default AdminDashboard;
