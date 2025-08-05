import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Form, ListGroup, Badge, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaPlus, FaMinus, FaTrash, FaShoppingCart } from 'react-icons/fa';

const CustomerOrder = () => {
  const [loading, setLoading] = useState(true);
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [notes, setNotes] = useState('');
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const navigate = useNavigate();

  // Check authentication
  useEffect(() => {
    const customerInfo = localStorage.getItem('customer_info');
    const token = localStorage.getItem('customer_token');
    
    if (!customerInfo || !token) {
      toast.error('Please log in to place an order');
      navigate('/customer/login');
    }
  }, [navigate]);

  // Fetch menu items
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const response = await axios.get('http://localhost/district24/server/api_menu.php');
        
        if (response.data.success) {
          setMenuItems(response.data.menu_items);
          
          // Extract unique categories
          const uniqueCategories = [...new Set(response.data.menu_items.map(item => item.category))];
          setCategories(uniqueCategories);
        } else {
          toast.error('Failed to load menu items');
        }
      } catch (error) {
        console.error('Error fetching menu:', error);
        toast.error('Network error. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  // Filter menu items by category
  const filteredMenuItems = activeCategory === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === activeCategory);

  // Add item to cart
  const addToCart = (item) => {
    const existingItem = cart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
      // Update quantity if item already in cart
      setCart(cart.map(cartItem => 
        cartItem.id === item.id 
          ? { ...cartItem, quantity: cartItem.quantity + 1 } 
          : cartItem
      ));
    } else {
      // Add new item to cart
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    
    toast.success(`Added ${item.name} to cart`);
  };

  // Update item quantity in cart
  const updateQuantity = (id, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(id);
      return;
    }
    
    setCart(cart.map(item => 
      item.id === id ? { ...item, quantity: newQuantity } : item
    ));
  };

  // Remove item from cart
  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
    toast.info('Item removed from cart');
  };

  // Calculate total price
  const calculateTotal = () => {
    return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  // Submit order
  const handleSubmitOrder = async () => {
    if (cart.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    setOrderSubmitting(true);
    
    try {
      const customerInfo = JSON.parse(localStorage.getItem('customer_info'));
      const token = localStorage.getItem('customer_token');
      
      if (!customerInfo || !token) {
        toast.error('Authentication error. Please log in again.');
        navigate('/customer/login');
        return;
      }
      
      const orderData = {
        customer_id: customerInfo.id,
        order_items: cart.map(item => ({
          item_id: item.id,
          item_name: item.name,
          quantity: item.quantity,
          price: item.price
        })),
        notes: notes,
        total_amount: calculateTotal()
      };
      
      const response = await axios.post(
        'http://localhost/district24/server/api_orders.php?action=create',
        orderData,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (response.data.success) {
        toast.success('Order placed successfully!');
        
        if (response.data.loyalty_points_earned) {
          toast.info(`You earned ${response.data.loyalty_points_earned} loyalty points!`);
        }
        
        // Clear cart and notes
        setCart([]);
        setNotes('');
        
        // Navigate to order confirmation
        navigate(`/customer/order-confirmation/${response.data.order_id}`);
      } else {
        toast.error(response.data.msg || 'Failed to place order');
      }
    } catch (error) {
      console.error('Order submission error:', error);
      toast.error('Network error. Please try again later.');
    } finally {
      setOrderSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <h3>Loading menu items...</h3>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="mb-4">Place Your Order</h2>
      
      <Row>
        {/* Menu Section */}
        <Col lg={8}>
          {/* Category Filter */}
          <div className="mb-4">
            <div className="d-flex flex-wrap gap-2">
              <Button 
                variant={activeCategory === 'all' ? 'primary' : 'outline-primary'} 
                onClick={() => setActiveCategory('all')}
                className="mb-2"
              >
                All Items
              </Button>
              
              {categories.map(category => (
                <Button 
                  key={category} 
                  variant={activeCategory === category ? 'primary' : 'outline-primary'}
                  onClick={() => setActiveCategory(category)}
                  className="mb-2"
                >
                  {category}
                </Button>
              ))}
            </div>
          </div>
          
          {/* Menu Items */}
          {filteredMenuItems.length === 0 ? (
            <Alert variant="info">No menu items available in this category</Alert>
          ) : (
            <Row xs={1} md={2} className="g-4">
              {filteredMenuItems.map(item => (
                <Col key={item.id}>
                  <Card className="h-100 shadow-sm">
                    {item.image_url && (
                      <Card.Img 
                        variant="top" 
                        src={item.image_url} 
                        alt={item.name}
                        style={{ height: '180px', objectFit: 'cover' }}
                      />
                    )}
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start">
                        <Card.Title>{item.name}</Card.Title>
                        <Badge bg="secondary">{item.category}</Badge>
                      </div>
                      <Card.Text className="text-muted">{item.description}</Card.Text>
                      <div className="d-flex justify-content-between align-items-center">
                        <strong>${parseFloat(item.price).toFixed(2)}</strong>
                        <Button 
                          variant="primary" 
                          size="sm" 
                          onClick={() => addToCart(item)}
                          disabled={!item.is_available}
                        >
                          <FaPlus className="me-1" /> Add to Cart
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Col>
        
        {/* Cart Section */}
        <Col lg={4}>
          <Card className="shadow-sm sticky-top" style={{ top: '20px' }}>
            <Card.Header className="bg-primary text-white">
              <h3 className="h5 mb-0">
                <FaShoppingCart className="me-2" /> Your Order
              </h3>
            </Card.Header>
            <Card.Body>
              {cart.length === 0 ? (
                <p className="text-center text-muted">Your cart is empty</p>
              ) : (
                <ListGroup variant="flush" className="mb-3">
                  {cart.map(item => (
                    <ListGroup.Item key={item.id} className="py-3">
                      <div className="d-flex justify-content-between">
                        <div>
                          <h6 className="my-0">{item.name}</h6>
                          <small className="text-muted">${parseFloat(item.price).toFixed(2)} each</small>
                        </div>
                        <span>${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                      <div className="d-flex align-items-center mt-2">
                        <Button 
                          variant="outline-secondary" 
                          size="sm" 
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          <FaMinus />
                        </Button>
                        <span className="mx-3">{item.quantity}</span>
                        <Button 
                          variant="outline-secondary" 
                          size="sm" 
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <FaPlus />
                        </Button>
                        <Button 
                          variant="outline-danger" 
                          size="sm" 
                          className="ms-auto"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <FaTrash />
                        </Button>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
              
              {cart.length > 0 && (
                <>
                  <Form.Group className="mb-3">
                    <Form.Label>Special Instructions</Form.Label>
                    <Form.Control 
                      as="textarea" 
                      rows={3} 
                      placeholder="Any special requests or notes for your order"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </Form.Group>
                  
                  <div className="d-flex justify-content-between mb-3">
                    <h5>Total:</h5>
                    <h5>${calculateTotal().toFixed(2)}</h5>
                  </div>
                  
                  <div className="d-grid">
                    <Button 
                      variant="success" 
                      size="lg" 
                      onClick={handleSubmitOrder}
                      disabled={orderSubmitting}
                    >
                      {orderSubmitting ? 'Processing...' : 'Place Order'}
                    </Button>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerOrder;
