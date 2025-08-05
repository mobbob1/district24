import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Form, Alert, ListGroup } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaStar } from 'react-icons/fa';

const CustomerFeedback = () => {
  const [loading, setLoading] = useState(true);
  const [recentOrders, setRecentOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  // Check authentication
  useEffect(() => {
    const customerInfo = localStorage.getItem('customer_info');
    const token = localStorage.getItem('customer_token');
    
    if (!customerInfo || !token) {
      toast.error('Please log in to provide feedback');
      navigate('/customer/login');
      return;
    }

    // Fetch recent orders that can be reviewed
    const fetchRecentOrders = async () => {
      try {
        const response = await axios.get(
          'http://localhost/district24/server/api_orders.php?action=recent_for_feedback',
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (response.data.success) {
          setRecentOrders(response.data.orders);
        } else {
          toast.error(response.data.msg || 'Failed to load recent orders');
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
        toast.error('Network error. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchRecentOrders();
  }, [navigate]);

  // Select an order for feedback
  const handleSelectOrder = (order) => {
    setSelectedOrder(order);
    // Reset feedback form
    setRating(0);
    setComments('');
  };

  // Submit feedback
  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    
    if (!selectedOrder) {
      toast.error('Please select an order to provide feedback');
      return;
    }
    
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    
    setSubmitting(true);
    
    try {
      const token = localStorage.getItem('customer_token');
      const customerInfo = JSON.parse(localStorage.getItem('customer_info'));
      
      const feedbackData = {
        order_id: selectedOrder.id,
        customer_id: customerInfo.id,
        rating: rating,
        comments: comments
      };
      
      const response = await axios.post(
        'http://localhost/district24/server/api_feedback.php?action=submit',
        feedbackData,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (response.data.success) {
        toast.success('Thank you for your feedback!');
        
        // Remove the order from the list
        setRecentOrders(recentOrders.filter(order => order.id !== selectedOrder.id));
        setSelectedOrder(null);
        setRating(0);
        setComments('');
        
        // If loyalty points were awarded
        if (response.data.loyalty_points_earned) {
          toast.info(`You earned ${response.data.loyalty_points_earned} loyalty points for your feedback!`);
        }
      } else {
        toast.error(response.data.msg || 'Failed to submit feedback');
      }
    } catch (error) {
      console.error('Feedback submission error:', error);
      toast.error('Network error. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <h3>Loading recent orders...</h3>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="mb-4">Provide Feedback</h2>
      
      <Row>
        {/* Recent Orders Section */}
        <Col lg={5} className="mb-4 mb-lg-0">
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h3 className="h5 mb-0">Recent Orders</h3>
            </Card.Header>
            <Card.Body>
              {recentOrders.length === 0 ? (
                <Alert variant="info">
                  You have no recent orders eligible for feedback. Orders are available for feedback once they are marked as delivered.
                </Alert>
              ) : (
                <ListGroup variant="flush">
                  {recentOrders.map(order => (
                    <ListGroup.Item 
                      key={order.id}
                      action
                      active={selectedOrder && selectedOrder.id === order.id}
                      onClick={() => handleSelectOrder(order)}
                      className="d-flex justify-content-between align-items-center py-3"
                    >
                      <div>
                        <div className="fw-bold">Order #{order.order_number}</div>
                        <div className="small text-muted">
                          {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}
                        </div>
                        <div className="small">${parseFloat(order.total_amount).toFixed(2)}</div>
                      </div>
                      <Button 
                        size="sm" 
                        variant={selectedOrder && selectedOrder.id === order.id ? "light" : "outline-primary"}
                      >
                        {selectedOrder && selectedOrder.id === order.id ? "Selected" : "Select"}
                      </Button>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Col>
        
        {/* Feedback Form Section */}
        <Col lg={7}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h3 className="h5 mb-0">Your Feedback</h3>
            </Card.Header>
            <Card.Body>
              {!selectedOrder ? (
                <Alert variant="info">
                  Please select an order from the list to provide feedback.
                </Alert>
              ) : (
                <Form onSubmit={handleSubmitFeedback}>
                  <div className="mb-4">
                    <h5>Order Details</h5>
                    <p className="mb-1"><strong>Order Number:</strong> {selectedOrder.order_number}</p>
                    <p className="mb-1"><strong>Date:</strong> {new Date(selectedOrder.created_at).toLocaleDateString()}</p>
                    <p className="mb-0"><strong>Total:</strong> ${parseFloat(selectedOrder.total_amount).toFixed(2)}</p>
                  </div>
                  
                  <Form.Group className="mb-4">
                    <Form.Label><h5>How would you rate your experience?</h5></Form.Label>
                    <div className="d-flex mb-2">
                      {[...Array(5)].map((_, i) => {
                        const ratingValue = i + 1;
                        return (
                          <label key={i} style={{ cursor: 'pointer', color: ratingValue <= (hover || rating) ? '#ffc107' : '#e4e5e9', fontSize: '2rem', marginRight: '10px' }}>
                            <input
                              type="radio"
                              name="rating"
                              value={ratingValue}
                              onClick={() => setRating(ratingValue)}
                              style={{ display: 'none' }}
                            />
                            <FaStar
                              onMouseEnter={() => setHover(ratingValue)}
                              onMouseLeave={() => setHover(0)}
                            />
                          </label>
                        );
                      })}
                    </div>
                    <div className="text-muted mb-3">
                      {rating === 1 && "Poor"}
                      {rating === 2 && "Fair"}
                      {rating === 3 && "Good"}
                      {rating === 4 && "Very Good"}
                      {rating === 5 && "Excellent"}
                    </div>
                  </Form.Group>
                  
                  <Form.Group className="mb-4">
                    <Form.Label><h5>Comments (Optional)</h5></Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={5}
                      placeholder="Please share your thoughts about the food, service, etc."
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </Form.Group>
                  
                  <div className="d-grid">
                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      disabled={submitting || rating === 0}
                    >
                      {submitting ? 'Submitting...' : 'Submit Feedback'}
                    </Button>
                  </div>
                </Form>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerFeedback;
