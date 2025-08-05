import React, { useState } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

const CustomerLogin = () => {
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  // Form validation schema
  const validationSchema = Yup.object({
    username: Yup.string()
      .required('Username is required'),
    password: Yup.string()
      .required('Password is required')
  });

  // Initial form values
  const initialValues = {
    username: '',
    password: ''
  };

  // Handle form submission
  const handleSubmit = async (values, { setSubmitting }) => {
    setSubmitting(true);
    
    try {
      // Send login request using the API utility
      const response = await api.customerAuth.login(values);
      
      console.log('Login response:', response);
      
      if (response.success) {
        toast.success('Login successful! Welcome back.');
        
        // Store token and customer info in localStorage
        localStorage.setItem('customer_token', response.token);
        localStorage.setItem('customer_info', JSON.stringify({
          id: response.customer.id,
          username: response.customer.username,
          name: response.customer.name,
          type: 'customer'
        }));
        
        // Redirect to customer home page
        navigate('/customer/home');
      } else {
        toast.error(response.msg || 'Login failed. Please check your credentials.');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      if (error.response && error.response.data) {
        toast.error(error.response.data.msg || 'Login failed. Please check your credentials.');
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
        <Col md={6} lg={5}>
          <Card className="shadow-sm">
            <Card.Header className="bg-primary text-white">
              <h2 className="h4 mb-0">Customer Login</h2>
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
                      <label htmlFor="username" className="form-label">Username</label>
                      <Field
                        type="text"
                        id="username"
                        name="username"
                        className={`form-control ${errors.username && touched.username ? 'is-invalid' : ''}`}
                        placeholder="Enter your username"
                      />
                      <ErrorMessage name="username" component="div" className="invalid-feedback" />
                    </div>

                    <div className="mb-4">
                      <label htmlFor="password" className="form-label">Password</label>
                      <Field
                        type="password"
                        id="password"
                        name="password"
                        className={`form-control ${errors.password && touched.password ? 'is-invalid' : ''}`}
                        placeholder="Enter your password"
                      />
                      <ErrorMessage name="password" component="div" className="invalid-feedback" />
                    </div>

                    <div className="mb-3 text-end">
                      <Link to="/customer/forgot-password">Forgot Password?</Link>
                    </div>

                    <div className="d-grid gap-2">
                      <Button 
                        type="submit" 
                        variant="primary" 
                        size="lg" 
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Logging In...' : 'Log In'}
                      </Button>
                    </div>
                  </Form>
                )}
              </Formik>
            </Card.Body>
            <Card.Footer className="text-center">
              <p className="mb-0">
                Don't have an account? <Link to="/customer/register">Create Account</Link>
              </p>
            </Card.Footer>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerLogin;
