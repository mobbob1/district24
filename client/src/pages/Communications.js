import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Badge, Tabs, Tab, Spinner, Modal, ListGroup } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';

const Communications = () => {
  // SMS Campaign States
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomers, setSelectedCustomers] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [campaignTitle, setCampaignTitle] = useState('');
  const [message, setMessage] = useState('');
  const [senderId, setSenderId] = useState('DISTRICT24');
  const [loading, setLoading] = useState(false);
  const [loadingCampaigns, setLoadingCampaigns] = useState(true);
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [messageCharCount, setMessageCharCount] = useState(0);
  const [activeTab, setActiveTab] = useState('compose');
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [showCampaignModal, setShowCampaignModal] = useState(false);

  // Fetch data on component mount
  useEffect(() => {
    fetchCampaigns();
    fetchTemplates();
    fetchCustomers();
  }, []);

  // Update character count when message changes
  useEffect(() => {
    setMessageCharCount(message.length);
  }, [message]);

  // Fetch SMS campaigns
  const fetchCampaigns = async () => {
    setLoadingCampaigns(true);
    try {
      const response = await axios.get('http://localhost/district24/server/api_sms.php');
      if (response.data && response.data.success) {
        setCampaigns(response.data.campaigns || []);
      } else {
        toast.error('Failed to fetch SMS campaigns');
      }
    } catch (error) {
      console.error('Error fetching campaigns:', error);
      toast.error('Error loading campaigns. Please try again.');
    } finally {
      setLoadingCampaigns(false);
    }
  };

  // Fetch SMS templates
  const fetchTemplates = async () => {
    setLoadingTemplates(true);
    try {
      // In a real app, you would fetch from your backend
      // For now, we'll use a mock response
      const mockTemplates = [
        { id: 1, name: 'Welcome Message', content: 'Welcome to District 24 Restaurant! Thank you for registering with us. Show this SMS to get 10% off on your first order.' },
        { id: 2, name: 'New Menu Alert', content: 'District 24 Restaurant has updated our menu! Check out our new dishes at [website]. Use code NEWMENU for 5% off your next order.' },
        { id: 3, name: 'Special Discount', content: 'Special offer for our valued customers! Get 15% off on all orders this weekend. Use promo code WEEKEND15 when ordering.' },
        { id: 4, name: 'Holiday Greetings', content: 'District 24 Restaurant wishes you happy holidays! We are open during the festive season with special holiday menu items.' }
      ];
      
      setTemplates(mockTemplates);
      setLoadingTemplates(false);
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Error loading templates. Please try again.');
      setLoadingTemplates(false);
    }
  };

  // Fetch customers
  const fetchCustomers = async () => {
    setLoadingCustomers(true);
    try {
      const response = await axios.get('http://localhost/district24/server/api_customers.php');
      if (response.data && response.data.success) {
        setCustomers(response.data.customers || []);
      } else {
        toast.error('Failed to fetch customers');
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
      toast.error('Error loading customers. Please try again.');
    } finally {
      setLoadingCustomers(false);
    }
  };

  // Handle select all customers
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(customers.map(customer => customer.id));
    }
    setSelectAll(!selectAll);
  };

  // Handle individual customer selection
  const handleSelectCustomer = (customerId) => {
    if (selectedCustomers.includes(customerId)) {
      setSelectedCustomers(selectedCustomers.filter(id => id !== customerId));
      setSelectAll(false);
    } else {
      setSelectedCustomers([...selectedCustomers, customerId]);
      if (selectedCustomers.length + 1 === customers.length) {
        setSelectAll(true);
      }
    }
  };

  // Use template
  const applyTemplate = (template) => {
    setMessage(template.content);
    setShowTemplateModal(false);
  };

  // View campaign details
  const viewCampaignDetails = (campaign) => {
    setSelectedCampaign(campaign);
    setShowCampaignModal(true);
  };

  // Send SMS campaign
  const sendSMSCampaign = async (e) => {
    e.preventDefault();
    
    if (!campaignTitle.trim()) {
      toast.error('Please enter a campaign title');
      return;
    }
    
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }
    
    if (selectedCustomers.length === 0 && !selectAll) {
      toast.error('Please select at least one recipient');
      return;
    }
    
    setLoading(true);
    
    try {
      const payload = {
        title: campaignTitle,
        message: message,
        sender_id: senderId,
        customer_ids: selectAll ? [] : selectedCustomers
      };
      
      const response = await axios.post('http://localhost/district24/server/api_sms.php', payload);
      
      if (response.data && response.data.success) {
        toast.success(`SMS sent successfully to ${response.data.recipients} recipients`);
        setCampaignTitle('');
        setMessage('');
        setSenderId('DISTRICT24');
        setSelectedCustomers([]);
        setSelectAll(false);
        fetchCampaigns();
        setActiveTab('history');
      } else {
        toast.error('Failed to send SMS: ' + (response.data?.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error sending SMS:', error);
      toast.error('Error sending SMS. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString();
  };

  // Get status badge color
  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'sent': return 'success';
      case 'pending': return 'warning';
      case 'failed': return 'danger';
      default: return 'secondary';
    }
  };

  return (
    <Container fluid className="py-4">
      <h2 className="mb-4">Communications</h2>
      
      <Tabs
        activeKey={activeTab}
        onSelect={(k) => setActiveTab(k)}
        className="mb-4"
      >
        <Tab eventKey="compose" title="Compose SMS">
          <Row>
            <Col lg={8}>
              <Card className="mb-4">
                <Card.Header className="bg-primary text-white">
                  <h3 className="h5 mb-0">Compose SMS Campaign</h3>
                </Card.Header>
                <Card.Body>
                  <Form onSubmit={sendSMSCampaign}>
                    <Form.Group className="mb-3">
                      <Form.Label>Campaign Title</Form.Label>
                      <Form.Control
                        type="text"
                        value={campaignTitle}
                        onChange={(e) => setCampaignTitle(e.target.value)}
                        placeholder="Enter campaign title"
                        required
                      />
                    </Form.Group>
                    
                    <Form.Group className="mb-3">
                      <Form.Label>Message</Form.Label>
                      <div className="d-flex justify-content-between align-items-center mb-2">
                        <Button 
                          variant="outline-secondary" 
                          size="sm"
                          onClick={() => setShowTemplateModal(true)}
                        >
                          Use Template
                        </Button>
                        <small className={messageCharCount > 160 ? 'text-danger' : 'text-muted'}>
                          {messageCharCount}/160 characters
                          {messageCharCount > 160 && ' (may be sent as multiple messages)'}
                        </small>
                      </div>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Enter your message"
                        required
                      />
                    </Form.Group>
                    
                    <Form.Group className="mb-3">
                      <Form.Label>Sender ID</Form.Label>
                      <Form.Control
                        type="text"
                        value={senderId}
                        onChange={(e) => setSenderId(e.target.value.toUpperCase())}
                        placeholder="Enter sender ID"
                        maxLength={11}
                        required
                      />
                      <Form.Text className="text-muted">
                        Sender ID must be registered with Mnotify (max 11 characters)
                      </Form.Text>
                    </Form.Group>
                    
                    <div className="d-grid gap-2">
                      <Button 
                        variant="primary" 
                        type="submit"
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
                            Sending...
                          </>
                        ) : (
                          'Send SMS'
                        )}
                      </Button>
                    </div>
                  </Form>
                </Card.Body>
              </Card>
            </Col>
            
            <Col lg={4}>
              <Card>
                <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
                  <h3 className="h5 mb-0">Recipients</h3>
                  <Form.Check
                    type="checkbox"
                    id="select-all"
                    label="Select All"
                    checked={selectAll}
                    onChange={handleSelectAll}
                    className="text-white"
                  />
                </Card.Header>
                <Card.Body style={{ maxHeight: '500px', overflowY: 'auto' }}>
                  {loadingCustomers ? (
                    <div className="text-center py-4">
                      <Spinner animation="border" variant="primary" />
                      <p className="mt-2">Loading customers...</p>
                    </div>
                  ) : customers.length === 0 ? (
                    <p className="text-center text-muted">No customers found</p>
                  ) : (
                    <ListGroup>
                      {customers.map(customer => (
                        <ListGroup.Item key={customer.id} className="d-flex justify-content-between align-items-center">
                          <div>
                            <div>{customer.name}</div>
                            <small className="text-muted">{customer.phone}</small>
                          </div>
                          <Form.Check
                            type="checkbox"
                            id={`customer-${customer.id}`}
                            checked={selectedCustomers.includes(customer.id)}
                            onChange={() => handleSelectCustomer(customer.id)}
                          />
                        </ListGroup.Item>
                      ))}
                    </ListGroup>
                  )}
                </Card.Body>
                <Card.Footer>
                  <small className="text-muted">
                    {selectedCustomers.length} of {customers.length} customers selected
                  </small>
                </Card.Footer>
              </Card>
            </Col>
          </Row>
        </Tab>
        
        <Tab eventKey="history" title="Campaign History">
          <Card>
            <Card.Header className="bg-primary text-white d-flex justify-content-between align-items-center">
              <h3 className="h5 mb-0">SMS Campaign History</h3>
              <Button 
                variant="light" 
                size="sm"
                onClick={fetchCampaigns}
              >
                Refresh
              </Button>
            </Card.Header>
            <Card.Body>
              {loadingCampaigns ? (
                <div className="text-center py-4">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2">Loading campaigns...</p>
                </div>
              ) : campaigns.length === 0 ? (
                <p className="text-center text-muted">No campaigns found</p>
              ) : (
                <Table responsive hover>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Date</th>
                      <th>Recipients</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map(campaign => (
                      <tr key={campaign.id}>
                        <td>{campaign.title}</td>
                        <td>{formatDate(campaign.created_at)}</td>
                        <td>{campaign.recipient_count}</td>
                        <td>
                          <Badge bg={getStatusBadgeColor(campaign.status)}>
                            {campaign.status.toUpperCase()}
                          </Badge>
                        </td>
                        <td>
                          <Button 
                            variant="outline-primary" 
                            size="sm"
                            onClick={() => viewCampaignDetails(campaign)}
                          >
                            View Details
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Tab>
      </Tabs>
      
      {/* Template Modal */}
      <Modal
        show={showTemplateModal}
        onHide={() => setShowTemplateModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>SMS Templates</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {loadingTemplates ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
              <p className="mt-2">Loading templates...</p>
            </div>
          ) : templates.length === 0 ? (
            <p className="text-center text-muted">No templates found</p>
          ) : (
            <ListGroup>
              {templates.map(template => (
                <ListGroup.Item 
                  key={template.id} 
                  action 
                  onClick={() => setSelectedTemplate(template)}
                  active={selectedTemplate?.id === template.id}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-1">{template.name}</h5>
                  </div>
                  <p className="mb-1">{template.content}</p>
                  <small className="text-muted">
                    {template.content.length} characters
                  </small>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowTemplateModal(false)}>
            Close
          </Button>
          <Button 
            variant="primary" 
            onClick={() => applyTemplate(selectedTemplate)}
            disabled={!selectedTemplate}
          >
            Use Template
          </Button>
        </Modal.Footer>
      </Modal>
      
      {/* Campaign Details Modal */}
      <Modal
        show={showCampaignModal}
        onHide={() => setShowCampaignModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Campaign Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedCampaign && (
            <>
              <h4>{selectedCampaign.title}</h4>
              <p><strong>Date:</strong> {formatDate(selectedCampaign.created_at)}</p>
              <p><strong>Status:</strong> 
                <Badge bg={getStatusBadgeColor(selectedCampaign.status)} className="ms-2">
                  {selectedCampaign.status.toUpperCase()}
                </Badge>
              </p>
              <p><strong>Recipients:</strong> {selectedCampaign.recipient_count}</p>
              
              <Card className="mb-3">
                <Card.Header>Message Content</Card.Header>
                <Card.Body>
                  <p>{selectedCampaign.message}</p>
                  <small className="text-muted">
                    {selectedCampaign.message.length} characters
                  </small>
                </Card.Body>
              </Card>
              
              {selectedCampaign.api_response && (
                <Card>
                  <Card.Header>API Response</Card.Header>
                  <Card.Body>
                    <pre style={{ maxHeight: '200px', overflow: 'auto' }}>
                      {JSON.stringify(JSON.parse(selectedCampaign.api_response), null, 2)}
                    </pre>
                  </Card.Body>
                </Card>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCampaignModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Communications;
