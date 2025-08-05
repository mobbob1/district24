import React, { useState } from 'react';
import { Container, Row, Col, Form, Button, Card, Spinner, ListGroup } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import '../pages/order-tracking.css';

const OrderTracking = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [orderItems, setOrderItems] = useState([]); // Ensure orderItems is always initialized as an array
  const [customerId, setCustomerId] = useState(null);
  const [validated, setValidated] = useState(false);

  const statusMap = {
    'pending': 0,
    'preparing': 1,
    'ready': 2,
    'delivered': 3,
    'cancelled': 4
  };

  const statusDescriptions = {
    'pending': 'Your order has been received and is waiting to be prepared.',
    'preparing': 'Our chefs are currently preparing your delicious meal.',
    'ready': 'Your order is ready for pickup or delivery.',
    'delivered': 'Your order has been delivered. Enjoy your meal!',
    'cancelled': 'This order has been cancelled.'
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    
    // Check if at least one field is filled
    if (!orderNumber && !phoneNumber) {
      toast.error('Please provide either an order number or a phone number');
      return;
    }
    
    if (form.checkValidity() === false) {
      e.stopPropagation();
      setValidated(true);
      return;
    }

    setValidated(true);
    setLoading(true);
    
    try {
      let customerId = null;
      
      // If phone number is provided, get customer ID
      if (phoneNumber) {
        const customerResponse = await axios.get(`http://localhost/district24/server/api_customers.php?phone=${phoneNumber}`);
        
        if (customerResponse.data && customerResponse.data.success && customerResponse.data.customers.length > 0) {
          customerId = customerResponse.data.customers[0].id;
          setCustomerId(customerId);
        } else if (orderNumber) {
          // If we have an order number but no valid phone, continue with order lookup
          // We'll try to find the order by order number only
        } else {
          toast.error('No customer found with this phone number.');
          setOrder(null);
          setOrderItems([]); // Ensure orderItems is reset to an empty array
          setLoading(false);
          return;
        }
      }
      
      // Build the query based on available information
      let orderQueryUrl = 'http://localhost/district24/server/api_orders.php?';
      
      if (orderNumber) {
        orderQueryUrl += `order_number=${orderNumber}`;
      }
      
      if (customerId) {
        orderQueryUrl += orderNumber ? `&customer_id=${customerId}` : `customer_id=${customerId}`;
      }
      
      // Get order by order number and/or customer ID
      const orderResponse = await axios.get(orderQueryUrl);
      
      if (orderResponse.data && orderResponse.data.success && orderResponse.data.orders.length > 0) {
        setOrder(orderResponse.data.orders[0]);
        
        // Get order items
        const orderItemsResponse = await axios.get(`http://localhost/district24/server/api_orders.php?order_id=${orderResponse.data.orders[0].id}&items=true`);
        
        if (orderItemsResponse.data && orderItemsResponse.data.success) {
          setOrderItems(orderItemsResponse.data.items);
        }
        
        toast.success('Order found!');
      } else {
        toast.error('No order found with the provided details.');
        setOrder(null);
        setOrderItems([]); // Ensure orderItems is reset to an empty array
      }
    } catch (error) {
      console.error('Error fetching order:', error);
      toast.error('Error tracking order. Please try again.');
      setOrder(null);
      setOrderItems([]); // Ensure orderItems is reset to an empty array
    } finally {
      setLoading(false);
    }
  };

  const renderStatusTracker = (status) => {
    if (!status || status === 'cancelled') return null;
    
    const currentStatusIndex = statusMap[status];
    
    return (
      <div className="status-tracker">
        <div className="status-line">
          {['pending', 'preparing', 'ready', 'delivered'].map((statusKey, index) => (
            <div 
              key={statusKey} 
              className={`status-progress ${index <= currentStatusIndex ? 'active' : ''}`}
            />
          ))}
        </div>
        <div className="status-labels">
          {['pending', 'preparing', 'ready', 'delivered'].map((statusKey, index) => (
            <div 
              key={statusKey} 
              className={`status-label ${status === statusKey ? 'current' : ''}`}
            >
              {statusKey.charAt(0).toUpperCase() + statusKey.slice(1)}
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Container className="order-tracking py-4">
      <Row className="justify-content-center mb-4">
        <Col md={8}>
          <Card>
            <Card.Header className="bg-primary text-white">
              <h2 className="h4 mb-0">Track Your Order</h2>
            </Card.Header>
            <Card.Body>
              <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Order Number</Form.Label>
                      <Form.Control
                        type="text"
                        value={orderNumber}
                        onChange={(e) => setOrderNumber(e.target.value)}
                        placeholder="Enter your order number"
                      />
                      <Form.Text className="text-muted">
                        At least one field is required.
                      </Form.Text>
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group className="mb-3">
                      <Form.Label>Phone Number</Form.Label>
                      <Form.Control
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Enter phone number used for order"
                      />
                      <Form.Text className="text-muted">
                        At least one field is required.
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>
                <Button 
                  variant="primary" 
                  type="submit" 
                  className="w-100"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Spinner
                        as="span"
                        animation="border"
                        size="sm"
                        role="status"
                        aria-hidden="true"
                        className="me-2"
                      />
                      Tracking...
                    </>
                  ) : (
                    'Track Order'
                  )}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {order && (
        <Row className="justify-content-center">
          <Col md={8}>
            <Card className="order-details">
              <Card.Header className="bg-success text-white">
                <h3 className="h5 mb-0">Order #{order.order_number}</h3>
              </Card.Header>
              <Card.Body>
                <div className="current-status mb-4">
                  <h4>Current Status: <span className="text-primary">{order.status.charAt(0).toUpperCase() + order.status.slice(1)}</span></h4>
                  <p>{statusDescriptions[order.status]}</p>
                  {renderStatusTracker(order.status)}
                </div>

                <h4>Order Details</h4>
                <Row className="mb-3">
                  <Col sm={6}>
                    <p><strong>Order Date:</strong> {new Date(order.created_at).toLocaleString()}</p>
                  </Col>
                  <Col sm={6}>
                    <p><strong>Total Amount:</strong> ₵{parseFloat(order.total_amount).toFixed(2)}</p>
                  </Col>
                </Row>

                <h4>Order Items</h4>
                <ListGroup className="mb-3">
                  {Array.isArray(orderItems) && orderItems.length > 0 ? (
                    orderItems.map((item, index) => (
                      <ListGroup.Item key={item.id || index} className="d-flex justify-content-between align-items-center">
                        <div>
                          <strong>{item.item_name || item.menu_item_name}</strong>
                          {item.notes && <div><small className="text-muted">{item.notes}</small></div>}
                        </div>
                        <div>
                          <span className="me-3">x{item.quantity}</span>
                          <span>₵{parseFloat(item.price).toFixed(2)}</span>
                        </div>
                      </ListGroup.Item>
                    ))
                  ) : (
                    <ListGroup.Item>No items found for this order.</ListGroup.Item>
                  )}
                </ListGroup>

                {order.notes && (
                  <div className="mb-3">
                    <h4>Order Notes</h4>
                    <p>{order.notes}</p>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </Container>
  );
};

export default OrderTracking;
