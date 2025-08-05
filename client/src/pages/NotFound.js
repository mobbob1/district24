import React from 'react';
import { Container, Row, Col, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaHome, FaArrowLeft } from 'react-icons/fa';

const NotFound = () => {
  return (
    <Container fluid className="not-found-container">
      <Row className="justify-content-center">
        <Col md={8} lg={6} className="text-center">
          <div className="not-found-content">
            <h1 className="display-1 fw-bold">404</h1>
            <h2 className="mb-4">Page Not Found</h2>
            <p className="mb-5">
              The page you are looking for might have been removed, had its name changed,
              or is temporarily unavailable.
            </p>
            <div className="d-flex justify-content-center gap-3">
              <Button 
                as={Link} 
                to="/" 
                variant="primary"
                className="me-2"
              >
                <FaHome className="me-2" /> Go Home
              </Button>
              <Button 
                variant="outline-secondary" 
                onClick={() => window.history.back()}
              >
                <FaArrowLeft className="me-2" /> Go Back
              </Button>
            </div>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default NotFound;
