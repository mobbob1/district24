import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const CustomerRegister = () => {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  // Form validation schema
  const validationSchema = Yup.object({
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
    date_of_birth: Yup.date()
      .required('Date of birth is required')
      .max(new Date(), 'Date of birth cannot be in the future'),
    username: Yup.string()
      .required('Username is required')
      .min(4, 'Username must be at least 4 characters')
      .max(20, 'Username must be less than 20 characters')
      .matches(
        /^[a-zA-Z0-9_]+$/,
        'Username can only contain letters, numbers, and underscores'
      ),
    password: Yup.string()
      .required('Password is required')
      .min(8, 'Password must be at least 8 characters'),
    confirmPassword: Yup.string()
      .required('Please confirm your password')
      .oneOf([Yup.ref('password'), null], 'Passwords must match')
  });

  // Initial form values
  const initialValues = {
    name: '',
    location: '',
    phone: '',
    email: '',
    date_of_birth: '',
    username: '',
    password: '',
    confirmPassword: ''
  };

  // Handle form submission
  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    setSubmitting(true);
    
    try {
      // Prepare data for API
      const registrationData = {
        name: values.name,
        location: values.location,
        phone: values.phone,
        email: values.email || null,
        date_of_birth: values.date_of_birth,
        username: values.username,
        password: values.password
      };
      
      console.log('Sending registration data:', registrationData);
      
      // Send registration request using the API utility
      const response = await api.customerAuth.register(registrationData);
      
      console.log('Registration response:', response);
      
      if (response.success) {
        toast.success('Registration successful! You can now place orders.');
        
        // Store token and customer info in localStorage
        localStorage.setItem('customer_token', response.token);
        localStorage.setItem('customer_info', JSON.stringify({
          id: response.customer_id,
          username: response.username,
          type: 'customer'
        }));
        
        // Redirect to customer home page
        navigate('/customer/home');
      } else {
        toast.error(response.msg || 'Registration failed. Please try again.');
      }
    } catch (error) {
      console.error('Registration error:', error);
      
      if (error.response && error.response.data) {
        toast.error(error.response.data.msg || 'Registration failed. Please try again.');
      } else {
        toast.error('Network error. Please check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h2 className="h4 mb-0">Create Customer Account</h2>
            </Card.Header>
            <Card.Body>
              <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
              >
                {({ isSubmitting, errors, touched }) => (
                  <Form>
                    <div className="mb-3">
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

                    <div className="mb-3">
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

                    <div className="mb-3">
                      <label htmlFor="phone" className="form-label">Phone Number</label>
                      <Field
                        type="text"
                        id="phone"
                        name="phone"
                        className={`form-control ${errors.phone && touched.phone ? 'is-invalid' : ''}`}
                        placeholder="Enter your phone number"
                      />
                      <ErrorMessage name="phone" component="div" className="invalid-feedback" />
                    </div>

                    <div className="mb-3">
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

                    <div className="mb-3">
                      <label htmlFor="date_of_birth" className="form-label">Date of Birth</label>
                      <Field
                        type="date"
                        id="date_of_birth"
                        name="date_of_birth"
                        className={`form-control ${errors.date_of_birth && touched.date_of_birth ? 'is-invalid' : ''}`}
                      />
                      <ErrorMessage name="date_of_birth" component="div" className="invalid-feedback" />
                    </div>

                    <hr className="my-4" />
                    <h5>Account Information</h5>

                    <div className="mb-3">
                      <label htmlFor="username" className="form-label">Username</label>
                      <Field
                        type="text"
                        id="username"
                        name="username"
                        className={`form-control ${errors.username && touched.username ? 'is-invalid' : ''}`}
                        placeholder="Choose a username"
                      />
                      <ErrorMessage name="username" component="div" className="invalid-feedback" />
                      <small className="form-text text-muted">
                        Username must be 4-20 characters and can only contain letters, numbers, and underscores.
                      </small>
                    </div>

                    <div className="mb-3">
                      <label htmlFor="password" className="form-label">Password</label>
                      <Field
                        type="password"
                        id="password"
                        name="password"
                        className={`form-control ${errors.password && touched.password ? 'is-invalid' : ''}`}
                        placeholder="Create a password"
                      />
                      <ErrorMessage name="password" component="div" className="invalid-feedback" />
                      <small className="form-text text-muted">
                        Password must be at least 8 characters long.
                      </small>
                    </div>

                    <div className="mb-4">
                      <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                      <Field
                        type="password"
                        id="confirmPassword"
                        name="confirmPassword"
                        className={`form-control ${errors.confirmPassword && touched.confirmPassword ? 'is-invalid' : ''}`}
                        placeholder="Confirm your password"
                      />
                      <ErrorMessage name="confirmPassword" component="div" className="invalid-feedback" />
                    </div>

                    <div className="d-grid gap-2">
                      <Button 
                        type="submit" 
                        variant="primary" 
                        size="lg" 
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Creating Account...' : 'Create Account'}
                      </Button>
                    </div>
                  </Form>
                )}
              </Formik>
            </Card.Body>
            <Card.Footer className="text-center">
              <p className="mb-0">
                Already have an account? <Link to="/customer/login">Log In</Link>
              </p>
            </Card.Footer>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerRegister;
