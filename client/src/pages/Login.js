import React, { useState, useContext, useEffect } from 'react';
import { Formik, Form, Field, ErrorMessage } from 'formik';
import * as Yup from 'yup';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { AuthContext } from '../context/AuthContext';

const Login = () => {
  const { login, error, clearErrors, token } = useContext(AuthContext);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (token) {
      navigate('/dashboard');
    }
  }, [token, navigate]);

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
  const handleSubmit = async (values) => {
    setSubmitting(true);
    clearErrors();
    
    const success = await login(values);
    
    if (success) {
      navigate('/dashboard');
    }
    
    setSubmitting(false);
  };

  return (
    <div className="login-container">
      <Container>
        <Row className="justify-content-center">
          <Col md={6} lg={4}>
            <Card className="login-card">
              <Card.Body>
                <div className="text-center mb-4">
                  <h2>District 24</h2>
                  <p className="text-muted">Staff Login</p>
                </div>

                <Formik
                  initialValues={initialValues}
                  validationSchema={validationSchema}
                  onSubmit={handleSubmit}
                >
                  {({ isSubmitting, errors, touched }) => (
                    <Form>
                      {error && <div className="alert alert-danger">{error}</div>}
                      
                      <div className="form-group mb-3">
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

                      <div className="form-group mb-4">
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

                      <div className="d-grid">
                        <button
                          type="submit"
                          className="btn btn-primary btn-lg"
                          disabled={isSubmitting || submitting}
                        >
                          {submitting ? 'Logging in...' : 'Login'}
                        </button>
                      </div>
                    </Form>
                  )}
                </Formik>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default Login;
