import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Alert, Badge, ListGroup, Modal, Tabs, Tab } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaGift, FaClock, FaCheck, FaTimes, FaHistory, FaPlus, FaMinus } from 'react-icons/fa';

const CustomerRewards = () => {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [selectedReward, setSelectedReward] = useState(null);
  const [redeeming, setRedeeming] = useState(false);
  const navigate = useNavigate();

  // Check authentication
  useEffect(() => {
    const customerInfo = localStorage.getItem('customer_info');
    const token = localStorage.getItem('customer_token');
    
    if (!customerInfo || !token) {
      toast.error('Please log in to access rewards');
      navigate('/customer/login');
      return;
    }

    // Fetch customer profile with loyalty points
    const fetchData = async () => {
      try {
        // Get profile with loyalty points
        const profileResponse = await axios.get(
          'http://localhost/district24/server/api_customer_auth.php?action=profile',
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (profileResponse.data.success) {
          setProfile(profileResponse.data.customer);
        } else {
          toast.error(profileResponse.data.msg || 'Failed to load profile');
          if (profileResponse.data.msg === 'Invalid token') {
            // Token expired or invalid
            localStorage.removeItem('customer_token');
            localStorage.removeItem('customer_info');
            navigate('/customer/login');
            return;
          }
        }

        // Get available rewards
        const rewardsResponse = await axios.get(
          'http://localhost/district24/server/api_rewards.php?action=list',
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (rewardsResponse.data.success) {
          setRewards(rewardsResponse.data.rewards);
        } else {
          toast.error('Failed to load rewards');
        }

        // Get loyalty transactions history
        const transactionsResponse = await axios.get(
          'http://localhost/district24/server/api_rewards.php?action=transactions',
          {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          }
        );

        if (transactionsResponse.data.success) {
          setTransactions(transactionsResponse.data.transactions);
        } else {
          toast.error('Failed to load transaction history');
        }
      } catch (error) {
        console.error('Error fetching rewards data:', error);
        toast.error('Network error. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate]);

  // Handle reward selection for redemption
  const handleSelectReward = (reward) => {
    setSelectedReward(reward);
    setShowRedeemModal(true);
  };

  // Handle reward redemption
  const handleRedeemReward = async () => {
    if (!selectedReward) return;
    
    // Check if customer has enough points
    if (profile.loyalty_points.balance < selectedReward.points_required) {
      toast.error('You do not have enough points to redeem this reward');
      setShowRedeemModal(false);
      return;
    }
    
    setRedeeming(true);
    
    try {
      const token = localStorage.getItem('customer_token');
      const customerInfo = JSON.parse(localStorage.getItem('customer_info'));
      
      const redemptionData = {
        customer_id: customerInfo.id,
        reward_id: selectedReward.id,
        points: selectedReward.points_required
      };
      
      const response = await axios.post(
        'http://localhost/district24/server/api_rewards.php?action=redeem',
        redemptionData,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      
      if (response.data.success) {
        toast.success(`Successfully redeemed ${selectedReward.name}!`);
        
        // Update profile with new points balance
        setProfile({
          ...profile,
          loyalty_points: {
            ...profile.loyalty_points,
            balance: profile.loyalty_points.balance - selectedReward.points_required,
            total_redeemed: profile.loyalty_points.total_redeemed + selectedReward.points_required
          }
        });
        
        // Add new transaction to history
        setTransactions([
          {
            id: response.data.transaction_id,
            type: 'redemption',
            points: selectedReward.points_required,
            description: `Redeemed: ${selectedReward.name}`,
            created_at: new Date().toISOString()
          },
          ...transactions
        ]);
        
        setShowRedeemModal(false);
      } else {
        toast.error(response.data.msg || 'Failed to redeem reward');
      }
    } catch (error) {
      console.error('Redemption error:', error);
      toast.error('Network error. Please try again later.');
    } finally {
      setRedeeming(false);
    }
  };

  if (loading) {
    return (
      <Container className="py-5 text-center">
        <h3>Loading rewards...</h3>
      </Container>
    );
  }

  return (
    <Container className="py-5">
      <h2 className="mb-4">Loyalty Rewards</h2>
      
      {/* Points Summary Card */}
      <Card className="mb-4 shadow-sm">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={4} className="text-center border-end">
              <h3 className="display-4 text-success">{profile?.loyalty_points?.balance || 0}</h3>
              <p className="lead mb-0">Available Points</p>
            </Col>
            <Col md={8}>
              <Row>
                <Col sm={6} className="mb-3 mb-sm-0">
                  <div className="d-flex align-items-center">
                    <div className="me-3">
                      <FaGift className="text-primary" size={24} />
                    </div>
                    <div>
                      <h5 className="mb-0">Total Earned</h5>
                      <p className="mb-0 text-muted">{profile?.loyalty_points?.total_earned || 0} points</p>
                    </div>
                  </div>
                </Col>
                <Col sm={6}>
                  <div className="d-flex align-items-center">
                    <div className="me-3">
                      <FaCheck className="text-success" size={24} />
                    </div>
                    <div>
                      <h5 className="mb-0">Total Redeemed</h5>
                      <p className="mb-0 text-muted">{profile?.loyalty_points?.total_redeemed || 0} points</p>
                    </div>
                  </div>
                </Col>
              </Row>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      
      <Tabs defaultActiveKey="rewards" className="mb-4">
        {/* Available Rewards Tab */}
        <Tab eventKey="rewards" title="Available Rewards">
          {rewards.length === 0 ? (
            <Alert variant="info" className="mt-3">
              No rewards are currently available. Please check back later.
            </Alert>
          ) : (
            <Row xs={1} md={2} lg={3} className="g-4">
              {rewards.map(reward => (
                <Col key={reward.id}>
                  <Card className="h-100 shadow-sm">
                    <Card.Body>
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <Card.Title>{reward.name}</Card.Title>
                        <Badge bg="primary">{reward.points_required} Points</Badge>
                      </div>
                      <Card.Text>{reward.description}</Card.Text>
                    </Card.Body>
                    <Card.Footer className="bg-white">
                      <Button 
                        variant="success" 
                        className="w-100"
                        disabled={profile.loyalty_points.balance < reward.points_required}
                        onClick={() => handleSelectReward(reward)}
                      >
                        {profile.loyalty_points.balance >= reward.points_required ? 'Redeem Reward' : 'Not Enough Points'}
                      </Button>
                    </Card.Footer>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </Tab>
        
        {/* Transaction History Tab */}
        <Tab eventKey="history" title="Transaction History">
          <Card className="shadow-sm">
            <Card.Body>
              {transactions.length === 0 ? (
                <Alert variant="info">
                  No transaction history available yet. Start earning points by placing orders!
                </Alert>
              ) : (
                <ListGroup variant="flush">
                  {transactions.map(transaction => (
                    <ListGroup.Item key={transaction.id} className="d-flex justify-content-between align-items-center py-3">
                      <div>
                        <div className="d-flex align-items-center">
                          {transaction.type === 'earned' ? (
                            <FaPlus className="text-success me-2" />
                          ) : (
                            <FaMinus className="text-danger me-2" />
                          )}
                          <span>{transaction.description}</span>
                        </div>
                        <small className="text-muted">
                          {new Date(transaction.created_at).toLocaleDateString()} at {new Date(transaction.created_at).toLocaleTimeString()}
                        </small>
                      </div>
                      <Badge 
                        bg={transaction.type === 'earned' ? 'success' : 'danger'}
                        className="fs-6"
                      >
                        {transaction.type === 'earned' ? '+' : '-'}{transaction.points} Points
                      </Badge>
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              )}
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
      
      {/* Redemption Confirmation Modal */}
      <Modal show={showRedeemModal} onHide={() => setShowRedeemModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Confirm Redemption</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>Are you sure you want to redeem the following reward?</p>
          <Card className="mb-3">
            <Card.Body>
              <h5>{selectedReward?.name}</h5>
              <p className="mb-1">{selectedReward?.description}</p>
              <p className="mb-0 text-primary fw-bold">{selectedReward?.points_required} Points</p>
            </Card.Body>
          </Card>
          <p className="mb-0">
            Your current balance: <strong>{profile?.loyalty_points?.balance || 0} Points</strong><br />
            Balance after redemption: <strong>{(profile?.loyalty_points?.balance || 0) - (selectedReward?.points_required || 0)} Points</strong>
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowRedeemModal(false)}>
            Cancel
          </Button>
          <Button 
            variant="success" 
            onClick={handleRedeemReward}
            disabled={redeeming}
          >
            {redeeming ? 'Processing...' : 'Confirm Redemption'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default CustomerRewards;
