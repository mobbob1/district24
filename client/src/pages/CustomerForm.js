import React, { useState, useEffect, useContext } from 'react';
import { Formik, Form, Field, ErrorMessage, FieldArray } from 'formik';
import * as Yup from 'yup';
import axios from 'axios';
import { toast } from 'react-toastify';
import { Container, Row, Col, Card, Table, Button } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';

const CustomerForm = () => {
  const { user, token } = useContext(AuthContext);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [orderDetails, setOrderDetails] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch menu items when component mounts
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const response = await axios.get('http://localhost/district24/server/api_menu.php');
        if (response.data.success) {
          setMenuItems(response.data.data || []);
        } else {
          // If API fails, use some sample menu items
          setMenuItems([
            { id: 1, name: 'Burger', price: 8.99 },
            { id: 2, name: 'Pizza', price: 12.99 },
            { id: 3, name: 'Salad', price: 6.99 },
            { id: 4, name: 'Drink', price: 2.99 }
          ]);
        }
      } catch (error) {
        console.error('Error fetching menu items:', error);
        // Use sample menu items if API fails
        setMenuItems([
          { id: 1, name: 'Burger', price: 8.99 },
          { id: 2, name: 'Pizza', price: 12.99 },
          { id: 3, name: 'Salad', price: 6.99 },
          { id: 4, name: 'Drink', price: 2.99 }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMenuItems();
  }, []);

  // Form validation schema
  const validationSchema = Yup.object({
    // Customer validation
    name: Yup.string()
      .required('Name is required')
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name must be less than 50 characters'),
    location: Yup.string()
      .required('Location is required')
      .max(100, 'Location must be less than 100 characters'),
    phone: Yup.string()
      .required('Phone number is required')
      .matches(
        /^[0-9]{10,15}$/,
        'Phone number must be between 10 and 15 digits'
      ),
    email: Yup.string()
      .email('Invalid email address')
      .nullable(),
    age_range: Yup.string()
      .required('Age range is required')
      .oneOf(['under18', '18-24', '25-34', '35-44', '45-54', '55-64', '65plus'], 'Invalid age range'),
    
    // Order validation
    orderItems: Yup.array().of(
      Yup.object().shape({
        item_id: Yup.string().required('Item is required').test('number', 'Item ID must be a number', (value) => !isNaN(parseInt(value))),
        quantity: Yup.number()
          .required('Quantity is required')
          .min(1, 'Quantity must be at least 1')
          .max(20, 'Quantity cannot exceed 20'),
        notes: Yup.string().max(200, 'Notes must be less than 200 characters')
      })
    ).min(1, 'At least one item is required'),
    orderNotes: Yup.string().max(500, 'Order notes must be less than 500 characters')
  });

  // Initial form values
  const initialValues = {
    // Customer info
    name: '',
    location: '',
    phone: '',
    email: '',
    age_range: '',
    
    // Order info
    orderItems: [
      { item_id: '', quantity: 1, notes: '' }
    ],
    orderNotes: ''
  };

  // Handle form submission
  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    console.log('Form values:', values);
    setSubmitting(true);
    
    try {
      // Set up request headers with authentication token if available
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      
      // First check if phone number exists
      console.log('Checking if phone exists:', values.phone);
      const phoneResponse = await axios.get(
        `http://localhost/district24/server/api_customers.php?phone=${values.phone}`,
        { headers }
      );
      console.log('Phone check response:', phoneResponse.data);
      let customerId;
      
      // If customer exists, use their ID
      if (phoneResponse.data.success && phoneResponse.data.exists) {
        customerId = phoneResponse.data.customer.id;
        console.log('Existing customer found with ID:', customerId);
        toast.info('Welcome back! Using your existing information.');
      } else {
        // Register new customer
        const customerData = {
          name: values.name,
          location: values.location,
          phone: values.phone,
          email: values.email || null,
          age_range: values.age_range
        };
        
        console.log('Customer data being sent:', customerData);
        console.log('Sending registration request to API...');
        try {
          const registerResponse = await axios.post(
            'http://localhost/district24/server/api_customers.php', 
            customerData,
            { headers }
          );
          console.log('Registration response:', registerResponse.data);
          
          if (!registerResponse.data.success) {
            console.error('Registration failed with error:', registerResponse.data.msg);
            throw new Error(registerResponse.data.msg || 'Failed to register customer');
          }
          
          customerId = registerResponse.data.data.id;
          console.log('New customer registered with ID:', customerId);
        } catch (regError) {
          console.error('Registration request failed:', regError);
          console.error('Full error object:', JSON.stringify(regError, null, 2));
          throw regError;
        }
      }
      
      // Prepare order items with data from the menu items
      const orderItems = values.orderItems.map(item => {
        // Find the selected menu item
        const menuItem = menuItems.find(mi => mi.id.toString() === item.item_id.toString());
        
        if (!menuItem) {
          console.error('Menu item not found for id:', item.item_id);
          return {
            name: "Unknown Item",
            price: 0,
            quantity: parseInt(item.quantity) || 1,
            notes: item.notes || ''
          };
        }
        
        return {
          name: menuItem.name,
          price: parseFloat(menuItem.price),
          quantity: parseInt(item.quantity) || 1,
          notes: item.notes || ''
        };
      });
      
      // Create order
      const orderData = {
        customer_id: customerId,
        items: orderItems,
        notes: values.orderNotes || '',
        status: 'pending'
      };
      
      console.log('Order data being sent:', orderData);
      
      try {
        console.log('Sending order request to API...');
        const orderResponse = await axios.post(
          'http://localhost/district24/server/api_orders.php', 
          orderData,
          { headers }
        );
        console.log('Order API response received:', orderResponse.data);
        
        if (!orderResponse.data.success) {
          console.error('Order creation failed with error:', orderResponse.data.msg);
          throw new Error(orderResponse.data.msg || 'Failed to create order');
        }
        
        // Get full order details
        const orderId = orderResponse.data.data.id;
        console.log('Order created with ID:', orderId);
        const orderDetailsResponse = await axios.get(
          `http://localhost/district24/server/api_orders.php?id=${orderId}`,
          { headers }
        );
        
        if (orderDetailsResponse.data.success) {
          setOrderDetails(orderDetailsResponse.data.data);
          setSuccess(true);
          resetForm();
          toast.success('Order placed successfully!');
        } else {
          setOrderDetails({
            id: orderId,
            order_number: orderResponse.data.data.order_number,
            total_amount: orderResponse.data.data.total_amount,
            items: orderItems
          });
          setSuccess(true);
          resetForm();
          toast.success('Order placed successfully!');
          toast.info('Some order details may not be displayed.');
        }
      } catch (err) {
        console.error('Error submitting form:', err);
        
        // Enhanced error logging
        if (err.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          console.error('Error response data:', err.response.data);
          console.error('Error response status:', err.response.status);
          console.error('Error response headers:', err.response.headers);
          
          const errorMsg = err.response.data?.msg || 'Registration failed. Please try again.';
          toast.error(`Error: ${errorMsg}`);
        } else if (err.request) {
          // The request was made but no response was received
          console.error('Error request:', err.request);
          toast.error('No response received from server. Please check your connection.');
        } else {
          // Something happened in setting up the request that triggered an Error
          console.error('Error message:', err.message);
          toast.error(`Error: ${err.message}`);
        }
      } finally {
        setSubmitting(false);
      }
    } catch (err) {
      console.error('Error submitting form:', err);
      
      // Enhanced error logging
      if (err.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error('Error response data:', err.response.data);
        console.error('Error response status:', err.response.status);
        console.error('Error response headers:', err.response.headers);
        
        const errorMsg = err.response.data?.msg || 'Registration failed. Please try again.';
        toast.error(`Error: ${errorMsg}`);
      } else if (err.request) {
        // The request was made but no response was received
        console.error('Error request:', err.request);
        toast.error('No response received from server. Please check your connection.');
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error('Error message:', err.message);
        toast.error(`Error: ${err.message}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate total price
  const calculateTotal = (items) => {
    return items.reduce((total, item) => {
      return total + (parseFloat(item.price) * parseInt(item.quantity));
    }, 0);
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  // Format price
  const formatPrice = (price) => {
    return `GH₵${parseFloat(price).toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="text-center p-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
        <p className="mt-3">Loading form...</p>
      </div>
    );
  }

  return (
    <div className="customer-form-container">
      <Container>
        <Row className="justify-content-center">
          <Col md={10} lg={8}>
            <Card className="customer-form">
              <Card.Body>
                <div className="restaurant-logo">
                  <h2>District 24</h2>
                  <p className="text-muted">Join our customer community</p>
                </div>

                {success ? (
                  <div className="text-center mb-4">
                    <div className="alert alert-success">
                      <h4>Thank You!</h4>
                      <p>Your registration and order have been successfully submitted.</p>
                      
                      {orderDetails && (
                        <div className="order-details mt-4">
                          <h5 className="mb-3">Order Details</h5>
                          
                          <div className="card">
                            <div className="card-body">
                              <div className="row mb-2">
                                <div className="col-6 text-start"><strong>Order Number:</strong></div>
                                <div className="col-6 text-end">{orderDetails.order_number}</div>
                              </div>
                              
                              <div className="row mb-2">
                                <div className="col-6 text-start"><strong>Customer:</strong></div>
                                <div className="col-6 text-end">{orderDetails.customer_name}</div>
                              </div>
                              
                              <div className="row mb-2">
                                <div className="col-6 text-start"><strong>Date:</strong></div>
                                <div className="col-6 text-end">{formatDate(orderDetails.created_at)}</div>
                              </div>
                              
                              <div className="row mb-2">
                                <div className="col-6 text-start"><strong>Status:</strong></div>
                                <div className="col-6 text-end">
                                  <span className="badge bg-warning text-dark">
                                    {orderDetails.status || 'Pending'}
                                  </span>
                                </div>
                              </div>
                              
                              {orderDetails.items && orderDetails.items.length > 0 && (
                                <div className="mt-3">
                                  <h6>Order Items</h6>
                                  <Table striped bordered hover size="sm" className="mt-2">
                                    <thead>
                                      <tr>
                                        <th>Item</th>
                                        <th>Qty</th>
                                        <th>Price</th>
                                        <th>Total</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {orderDetails.items.map((item, index) => (
                                        <tr key={index}>
                                          <td>{item.name || item.item_name}</td>
                                          <td>{item.quantity}</td>
                                          <td>{formatPrice(item.price)}</td>
                                          <td>{formatPrice(item.price * item.quantity)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                    <tfoot>
                                      <tr>
                                        <td colSpan="3" className="text-end"><strong>Total:</strong></td>
                                        <td>{formatPrice(orderDetails.total_amount || 0)}</td>
                                      </tr>
                                    </tfoot>
                                  </Table>
                                </div>
                              )}
                              
                              <div className="mt-3">
                                <p className="mb-1">Your order is being processed. You can track its status using your order number.</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <Formik
                    initialValues={initialValues}
                    validationSchema={validationSchema}
                    onSubmit={handleSubmit}
                  >
                    {({ isSubmitting, errors, touched, values, setFieldValue }) => (
                      <Form>
                        <h5 className="mb-3">Customer Information</h5>
                        <div className="form-group mb-3">
                          <label htmlFor="name" className="form-label">Full Name</label>
                          <Field
                            type="text"
                            id="name"
                            name="name"
                            className={`form-control ${errors.name && touched.name ? 'is-invalid' : ''}`}
                            placeholder="Enter your full name"
                          />
                          <ErrorMessage name="name" component="div" className="invalid-feedback" />
                        </div>

                        <div className="form-group mb-3">
                          <label htmlFor="location" className="form-label">Location/Address</label>
                          <Field
                            type="text"
                            id="location"
                            name="location"
                            className={`form-control ${errors.location && touched.location ? 'is-invalid' : ''}`}
                            placeholder="Enter your location or address"
                          />
                          <ErrorMessage name="location" component="div" className="invalid-feedback" />
                        </div>

                        <div className="form-group mb-3">
                          <label htmlFor="phone" className="form-label">Phone Number</label>
                          <Field
                            type="tel"
                            id="phone"
                            name="phone"
                            className={`form-control ${errors.phone && touched.phone ? 'is-invalid' : ''}`}
                            placeholder="Enter your phone number"
                          />
                          <ErrorMessage name="phone" component="div" className="invalid-feedback" />
                        </div>

                        <div className="form-group mb-3">
                          <label htmlFor="email" className="form-label">Email Address (Optional)</label>
                          <Field
                            type="email"
                            id="email"
                            name="email"
                            className={`form-control ${errors.email && touched.email ? 'is-invalid' : ''}`}
                            placeholder="Enter your email address (optional)"
                          />
                          <ErrorMessage name="email" component="div" className="invalid-feedback" />
                        </div>

                        <div className="form-group mb-4">
                          <label htmlFor="age_range" className="form-label">Age Range</label>
                          <Field
                            as="select"
                            id="age_range"
                            name="age_range"
                            className={`form-control ${errors.age_range && touched.age_range ? 'is-invalid' : ''}`}
                          >
                            <option value="">Select your age range</option>
                            <option value="under18">Under 18</option>
                            <option value="18-24">18-24</option>
                            <option value="25-34">25-34</option>
                            <option value="35-44">35-44</option>
                            <option value="45-54">45-54</option>
                            <option value="55-64">55-64</option>
                            <option value="65plus">65 and above</option>
                          </Field>
                          <ErrorMessage name="age_range" component="div" className="invalid-feedback" />
                        </div>

                        <hr className="my-4" />
                        
                        <h5 className="mb-3">Order Information</h5>
                        
                        <FieldArray name="orderItems">
                          {({ remove, push }) => (
                            <div>
                              {values.orderItems.map((item, index) => (
                                <div key={index} className="order-item-row mb-3 p-3 border rounded">
                                  <div className="row align-items-center">
                                    <div className="col-md-4 mb-2 mb-md-0">
                                      <label htmlFor={`orderItems.${index}.item_id`} className="form-label">Item</label>
                                      <select
                                        id={`orderItems.${index}.item_id`}
                                        name={`orderItems.${index}.item_id`}
                                        value={values.orderItems[index].item_id}
                                        className={`form-control ${
                                          errors.orderItems && 
                                          errors.orderItems[index] && 
                                          errors.orderItems[index].item_id && 
                                          touched.orderItems && 
                                          touched.orderItems[index] && 
                                          touched.orderItems[index].item_id ? 'is-invalid' : ''
                                        }`}
                                        onChange={(e) => setFieldValue(`orderItems.${index}.item_id`, e.target.value)}
                                      >
                                        <option value="">Select an item</option>
                                        {menuItems.map(menuItem => (
                                          <option key={menuItem.id} value={menuItem.id}>
                                            {menuItem.name} - {formatPrice(menuItem.price)}
                                          </option>
                                        ))}
                                      </select>
                                      {errors.orderItems && 
                                       errors.orderItems[index] && 
                                       errors.orderItems[index].item_id && 
                                       touched.orderItems && 
                                       touched.orderItems[index] && 
                                       touched.orderItems[index].item_id && (
                                        <div className="invalid-feedback d-block">
                                          {errors.orderItems[index].item_id}
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="col-md-2 mb-2 mb-md-0">
                                      <label htmlFor={`orderItems.${index}.quantity`} className="form-label">Qty</label>
                                      <Field
                                        type="number"
                                        id={`orderItems.${index}.quantity`}
                                        name={`orderItems.${index}.quantity`}
                                        min="1"
                                        max="20"
                                        className={`form-control ${
                                          errors.orderItems && 
                                          errors.orderItems[index] && 
                                          errors.orderItems[index].quantity && 
                                          touched.orderItems && 
                                          touched.orderItems[index] && 
                                          touched.orderItems[index].quantity ? 'is-invalid' : ''
                                        }`}
                                      />
                                      {errors.orderItems && 
                                       errors.orderItems[index] && 
                                       errors.orderItems[index].quantity && 
                                       touched.orderItems && 
                                       touched.orderItems[index] && 
                                       touched.orderItems[index].quantity && (
                                        <div className="invalid-feedback d-block">
                                          {errors.orderItems[index].quantity}
                                        </div>
                                      )}
                                    </div>
                                    
                                    <div className="col-md-5 mb-2 mb-md-0">
                                      <label htmlFor={`orderItems.${index}.notes`} className="form-label">Notes (Optional)</label>
                                      <Field
                                        type="text"
                                        id={`orderItems.${index}.notes`}
                                        name={`orderItems.${index}.notes`}
                                        className="form-control"
                                        placeholder="Special instructions"
                                      />
                                    </div>
                                    
                                    <div className="col-md-1 d-flex align-items-end justify-content-center">
                                      {index > 0 && (
                                        <button
                                          type="button"
                                          className="btn btn-danger btn-sm"
                                          onClick={() => remove(index)}
                                        >
                                          <i className="bi bi-trash"></i>
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                              
                              <div className="text-center mb-3">
                                <button
                                  type="button"
                                  className="btn btn-secondary"
                                  onClick={() => push({ item_id: '', quantity: 1, notes: '' })}
                                >
                                  Add Another Item
                                </button>
                              </div>
                            </div>
                          )}
                        </FieldArray>
                        
                        <div className="form-group mb-4">
                          <label htmlFor="orderNotes" className="form-label">Order Notes (Optional)</label>
                          <Field
                            as="textarea"
                            id="orderNotes"
                            name="orderNotes"
                            className="form-control"
                            placeholder="Any additional notes for your order"
                            rows="3"
                          />
                        </div>
                        
                        {/* Order Summary */}
                        <div className="order-summary card mb-4">
                          <div className="card-header">
                            <h5 className="mb-0">Order Summary</h5>
                          </div>
                          <div className="card-body">
                            <Table striped bordered size="sm">
                              <thead>
                                <tr>
                                  <th>Item</th>
                                  <th>Qty</th>
                                  <th>Price</th>
                                  <th>Total</th>
                                </tr>
                              </thead>
                              <tbody>
                                {values.orderItems.map((item, index) => {
                                  const menuItem = menuItems.find(mi => Number(mi.id) === Number(item.item_id));
                                  const itemName = menuItem ? menuItem.name : 'Select an item';
                                  const itemPrice = menuItem ? menuItem.price : 0;
                                  const quantity = parseInt(item.quantity) || 0;
                                  const total = itemPrice * quantity;
                                  
                                  return (
                                    <tr key={index}>
                                      <td>{itemName}</td>
                                      <td>{quantity}</td>
                                      <td>{formatPrice(itemPrice)}</td>
                                      <td>{formatPrice(total)}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                              <tfoot>
                                <tr>
                                  <td colSpan="3" className="text-end"><strong>Total:</strong></td>
                                  <td>
                                    {formatPrice(
                                      values.orderItems.reduce((sum, item) => {
                                        const menuItem = menuItems.find(mi => Number(mi.id) === Number(item.item_id));
                                        const itemPrice = menuItem ? menuItem.price : 0;
                                        const quantity = parseInt(item.quantity) || 0;
                                        return sum + (itemPrice * quantity);
                                      }, 0)
                                    )}
                                  </td>
                                </tr>
                              </tfoot>
                            </Table>
                          </div>
                        </div>

                        <div className="d-grid">
                          <button
                            type="submit"
                            className="btn btn-primary btn-lg"
                            disabled={isSubmitting || submitting}
                          >
                            {submitting ? 'Submitting...' : 'Register & Place Order'}
                          </button>
                        </div>
                      </Form>
                    )}
                  </Formik>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default CustomerForm;
