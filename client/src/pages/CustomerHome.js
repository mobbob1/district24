import React from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaUtensils, FaComments, FaGift } from 'react-icons/fa';

const CustomerHome = () => {
  return (
    <Container className="customer-home py-5">
      <Row className="text-center mb-5">
        <Col>
          <h1 className="display-4">Welcome to District 24</h1>
          <p className="lead">Experience delicious food and earn rewards with every order</p>
        </Col>
      </Row>

      <Row className="mb-5">
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm hover-card">
            <Card.Body className="text-center py-5">
              <FaUtensils className="feature-icon mb-3" />
              <Card.Title>Order Food</Card.Title>
              <Card.Text>
                Browse our menu and place your order online. Quick, easy, and convenient.
              </Card.Text>
              <Link to="/customer/order">
                <Button variant="primary" className="mt-3">Order Now</Button>
              </Link>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm hover-card">
            <Card.Body className="text-center py-5">
              <FaComments className="feature-icon mb-3" />
              <Card.Title>Share Feedback</Card.Title>
              <Card.Text>
                Tell us about your experience and earn loyalty points with every feedback.
              </Card.Text>
              <Link to="/customer/feedback">
                <Button variant="primary" className="mt-3">Give Feedback</Button>
              </Link>
            </Card.Body>
          </Card>
        </Col>
        
        <Col md={4} className="mb-4">
          <Card className="h-100 shadow-sm hover-card">
            <Card.Body className="text-center py-5">
              <FaGift className="feature-icon mb-3" />
              <Card.Title>Loyalty Rewards</Card.Title>
              <Card.Text>
                Earn points with every order and redeem them for exciting rewards.
              </Card.Text>
              <Link to="/customer/rewards">
                <Button variant="primary" className="mt-3">View Rewards</Button>
              </Link>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="text-center mt-5">
        <Col>
          <h2>New to District 24?</h2>
          <p>Create an account to start ordering and earning rewards</p>
          <Link to="/customer/register">
            <Button variant="outline-primary" size="lg" className="me-3">Register</Button>
          </Link>
          <Link to="/customer/login">
            <Button variant="primary" size="lg">Login</Button>
          </Link>
        </Col>
      </Row>
    </Container>
  );
};

export default CustomerHome;
