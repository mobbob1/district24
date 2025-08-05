import React, { useState } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Form } from 'react-bootstrap';

const DebugForm = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiUrl, setApiUrl] = useState('http://localhost/district24/server/api_customers.php');
  const [requestData, setRequestData] = useState(JSON.stringify({
    name: "Test User",
    location: "Test Location",
    phone: "0123456789",
    email: "test@example.com",
    ageRange: "25-34"
  }, null, 2));
  const [responseData, setResponseData] = useState('');
  const [requestMethod, setRequestMethod] = useState('POST');
  const [debugInfo, setDebugInfo] = useState({});

  const runTest = async () => {
    setLoading(true);
    setResult(null);
    setResponseData('');
    
    try {
      // Parse the request data
      const parsedData = JSON.parse(requestData);
      
      // Record debug info
      const debugStart = {
        timestamp: new Date().toISOString(),
        url: apiUrl,
        method: requestMethod,
        data: parsedData
      };
      
      // Make the request
      let response;
      if (requestMethod === 'GET') {
        // Convert data to query params
        const params = new URLSearchParams();
        Object.keys(parsedData).forEach(key => {
          params.append(key, parsedData[key]);
        });
        response = await axios.get(`${apiUrl}?${params.toString()}`);
      } else {
        response = await axios.post(apiUrl, parsedData);
      }
      
      // Update debug info
      const debugComplete = {
        ...debugStart,
        responseStatus: response.status,
        responseStatusText: response.statusText,
        responseHeaders: response.headers,
        responseTime: new Date().toISOString()
      };
      
      setDebugInfo(debugComplete);
      setResult({
        success: true,
        status: response.status,
        statusText: response.statusText
      });
      setResponseData(JSON.stringify(response.data, null, 2));
    } catch (error) {
      console.error('Error during test:', error);
      
      // Update debug info with error
      const debugError = {
        timestamp: new Date().toISOString(),
        url: apiUrl,
        method: requestMethod,
        error: {
          message: error.message,
          code: error.code,
          name: error.name
        }
      };
      
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        debugError.responseStatus = error.response.status;
        debugError.responseData = error.response.data;
        debugError.responseHeaders = error.response.headers;
        
        setResult({
          success: false,
          status: error.response.status,
          statusText: error.response.statusText,
          message: error.message
        });
        setResponseData(JSON.stringify(error.response.data, null, 2));
      } else if (error.request) {
        // The request was made but no response was received
        debugError.request = 'Request made but no response received';
        
        setResult({
          success: false,
          message: 'No response received from server',
          error: error.message
        });
      } else {
        // Something happened in setting up the request that triggered an Error
        setResult({
          success: false,
          message: 'Error setting up request',
          error: error.message
        });
      }
      
      setDebugInfo(debugError);
    } finally {
      setLoading(false);
    }
  };

  const runDatabaseDebug = async () => {
    setLoading(true);
    setResult(null);
    setResponseData('');
    
    try {
      const response = await axios.get('http://localhost/district24/server/debug_db.php');
      setResult({
        success: true,
        status: response.status,
        statusText: response.statusText
      });
      setResponseData(JSON.stringify(response.data, null, 2));
    } catch (error) {
      console.error('Error during database debug:', error);
      setResult({
        success: false,
        message: 'Database debug failed',
        error: error.message
      });
      
      if (error.response) {
        setResponseData(JSON.stringify(error.response.data, null, 2));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col md={10}>
          <Card>
            <Card.Header as="h5">API Debug Tool</Card.Header>
            <Card.Body>
              <Form>
                <Form.Group className="mb-3">
                  <Form.Label>API URL</Form.Label>
                  <Form.Control 
                    type="text" 
                    value={apiUrl} 
                    onChange={(e) => setApiUrl(e.target.value)} 
                  />
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Request Method</Form.Label>
                  <Form.Select 
                    value={requestMethod} 
                    onChange={(e) => setRequestMethod(e.target.value)}
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Request Data (JSON)</Form.Label>
                  <Form.Control 
                    as="textarea" 
                    rows={8} 
                    value={requestData} 
                    onChange={(e) => setRequestData(e.target.value)} 
                  />
                </Form.Group>
                
                <div className="d-flex gap-2 mb-3">
                  <Button 
                    variant="primary" 
                    onClick={runTest} 
                    disabled={loading}
                  >
                    {loading ? 'Running...' : 'Run API Test'}
                  </Button>
                  
                  <Button 
                    variant="info" 
                    onClick={runDatabaseDebug} 
                    disabled={loading}
                  >
                    Run Database Debug
                  </Button>
                </div>
              </Form>
              
              {result && (
                <div className={`alert ${result.success ? 'alert-success' : 'alert-danger'} mt-3`}>
                  <h5>{result.success ? 'Success!' : 'Error!'}</h5>
                  <p>
                    {result.success 
                      ? `Status: ${result.status} ${result.statusText}` 
                      : `${result.message} ${result.error ? `(${result.error})` : ''}`
                    }
                  </p>
                </div>
              )}
              
              {responseData && (
                <div className="mt-3">
                  <h5>Response:</h5>
                  <pre className="bg-light p-3 rounded" style={{ maxHeight: '300px', overflow: 'auto' }}>
                    {responseData}
                  </pre>
                </div>
              )}
              
              {Object.keys(debugInfo).length > 0 && (
                <div className="mt-3">
                  <h5>Debug Information:</h5>
                  <pre className="bg-light p-3 rounded" style={{ maxHeight: '200px', overflow: 'auto' }}>
                    {JSON.stringify(debugInfo, null, 2)}
                  </pre>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
};

export default DebugForm;
