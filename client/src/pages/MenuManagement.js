import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Form, Button, Table, Modal, Badge } from 'react-bootstrap';
import { toast } from 'react-toastify';
import axios from 'axios';
import { FaEdit, FaTrash, FaPlus } from 'react-icons/fa';

const MenuManagement = () => {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState('add'); // 'add' or 'edit'
  const [currentItem, setCurrentItem] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    is_available: true,
    image_url: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  // Fetch menu items and categories on component mount
  useEffect(() => {
    fetchMenuItems();
    fetchCategories();
  }, []);

  // Fetch menu items from API
  const fetchMenuItems = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost/district24/server/api_menu.php');
      setMenuItems(res.data.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching menu items:', err);
      setError('Failed to load menu items. Please try again.');
      setLoading(false);
    }
  };

  // Fetch categories from API
  const fetchCategories = async () => {
    try {
      const res = await axios.get('http://localhost/district24/server/api_menu.php?categories=true');
      setCategories(res.data.data);
    } catch (err) {
      console.error('Error fetching categories:', err);
      toast.error('Failed to load categories. Please try again.');
    }
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  // Handle image file selection
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    } else {
      setImageFile(null);
      setImagePreview('');
    }
  };

  // Open modal for adding new item
  const handleAddItem = () => {
    setModalMode('add');
    setCurrentItem(null);
    setFormData({
      name: '',
      description: '',
      price: '',
      category_id: categories.length > 0 ? categories[0].id : '',
      is_available: true,
      image_url: ''
    });
    setImageFile(null);
    setImagePreview('');
    setShowModal(true);
  };

  // Open modal for editing existing item
  const handleEditItem = (item) => {
    setModalMode('edit');
    setCurrentItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      category_id: item.category_id,
      is_available: item.is_available,
      image_url: item.image_url || ''
    });
    setImageFile(null);
    setImagePreview(item.image_url || '');
    setShowModal(true);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Form validation
    if (!formData.name.trim()) {
      toast.error('Item name is required');
      return;
    }
    
    if (!formData.price || isNaN(parseFloat(formData.price)) || parseFloat(formData.price) <= 0) {
      toast.error('Please enter a valid price');
      return;
    }
    
    if (!formData.category_id) {
      toast.error('Please select a category');
      return;
    }
    
    try {
      setLoading(true);
      
      // Create FormData object for file upload
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('description', formData.description);
      submitData.append('price', parseFloat(formData.price));
      submitData.append('category_id', formData.category_id);
      submitData.append('is_available', formData.is_available);
      
      if (imageFile) {
        submitData.append('image', imageFile);
      } else if (formData.image_url) {
        submitData.append('image_url', formData.image_url);
      }
      
      let res;
      if (modalMode === 'add') {
        res = await axios.post('http://localhost/district24/server/api_menu.php', submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        toast.success('Menu item added successfully');
      } else {
        res = await axios.put(`http://localhost/district24/server/api_menu.php?item_id=${currentItem.id}`, submitData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        toast.success('Menu item updated successfully');
      }
      
      // Refresh menu items
      fetchMenuItems();
      
      // Close modal
      setShowModal(false);
      setLoading(false);
    } catch (err) {
      console.error(`Error ${modalMode === 'add' ? 'adding' : 'updating'} menu item:`, err);
      toast.error(`Failed to ${modalMode === 'add' ? 'add' : 'update'} menu item. Please try again.`);
      setLoading(false);
    }
  };

  // Handle item deletion
  const handleDeleteItem = async (itemId) => {
    if (window.confirm('Are you sure you want to delete this menu item?')) {
      try {
        setLoading(true);
        await axios.delete(`http://localhost/district24/server/api_menu.php?item_id=${itemId}`);
        
        // Update local state
        setMenuItems(menuItems.filter(item => item.id !== itemId));
        
        toast.success('Menu item deleted successfully');
        setLoading(false);
      } catch (err) {
        console.error('Error deleting menu item:', err);
        toast.error('Failed to delete menu item. Please try again.');
        setLoading(false);
      }
    }
  };

  // Handle toggling item availability
  const handleToggleAvailability = async (item) => {
    try {
      setLoading(true);
      
      const updatedItem = {
        ...item,
        is_available: !item.is_available
      };
      
      await axios.put(`http://localhost/district24/server/api_menu.php?item_id=${item.id}&availability=${!item.is_available}`, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      // Update local state
      setMenuItems(menuItems.map(menuItem => 
        menuItem.id === item.id ? { ...menuItem, is_available: !menuItem.is_available } : menuItem
      ));
      
      toast.success(`Item ${updatedItem.is_available ? 'available' : 'unavailable'} for ordering`);
      setLoading(false);
    } catch (err) {
      console.error('Error updating item availability:', err);
      toast.error('Failed to update item availability. Please try again.');
      setLoading(false);
    }
  };

  // Format price for display
  const formatPrice = (price) => {
    return `$${parseFloat(price).toFixed(2)}`;
  };

  // Get category name by ID
  const getCategoryName = (categoryId) => {
    const category = categories.find(cat => cat.id === categoryId);
    return category ? category.name : 'Unknown';
  };

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">Menu Management</h1>
      
      <Card className="mb-4">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0">Menu Items</h5>
            <Button variant="primary" onClick={handleAddItem}>
              <FaPlus className="me-1" /> Add New Item
            </Button>
          </div>
          
          {loading && !error ? (
            <div className="spinner-container">
              <div className="spinner"></div>
            </div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : (
            <div className="table-container">
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>Description</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {menuItems.length > 0 ? (
                    menuItems.map((item) => (
                      <tr key={item.id}>
                        <td>
                          {item.image_url ? (
                            <img 
                              src={item.image_url} 
                              alt={item.name} 
                              style={{ width: '50px', height: '50px', objectFit: 'cover' }}
                            />
                          ) : (
                            <div 
                              className="bg-secondary text-white d-flex align-items-center justify-content-center"
                              style={{ width: '50px', height: '50px' }}
                            >
                              No img
                            </div>
                          )}
                        </td>
                        <td>{item.name}</td>
                        <td>{getCategoryName(item.category_id)}</td>
                        <td>
                          {item.description && item.description.length > 50
                            ? `${item.description.substring(0, 50)}...`
                            : item.description || 'No description'}
                        </td>
                        <td>{formatPrice(item.price)}</td>
                        <td>
                          <Badge bg={item.is_available ? 'success' : 'danger'}>
                            {item.is_available ? 'Available' : 'Unavailable'}
                          </Badge>
                        </td>
                        <td>
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            className="me-1"
                            onClick={() => handleEditItem(item)}
                          >
                            <FaEdit />
                          </Button>
                          <Button 
                            variant={item.is_available ? 'outline-warning' : 'outline-success'} 
                            size="sm" 
                            className="me-1"
                            onClick={() => handleToggleAvailability(item)}
                          >
                            {item.is_available ? 'Mark Unavailable' : 'Mark Available'}
                          </Button>
                          <Button 
                            variant="outline-danger" 
                            size="sm"
                            onClick={() => handleDeleteItem(item.id)}
                          >
                            <FaTrash />
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="text-center">No menu items found</td>
                    </tr>
                  )}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>
      
      {/* Add/Edit Menu Item Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>{modalMode === 'add' ? 'Add New Menu Item' : 'Edit Menu Item'}</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Item Name*</Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter item name"
                    required
                  />
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Price*</Form.Label>
                  <Form.Control
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="Enter price"
                    step="0.01"
                    min="0"
                    required
                  />
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Category*</Form.Label>
                  <Form.Select
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleInputChange}
                    required
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Check
                    type="checkbox"
                    label="Available for ordering"
                    name="is_available"
                    checked={formData.is_available}
                    onChange={handleInputChange}
                  />
                </Form.Group>
              </Col>
              
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    placeholder="Enter item description"
                  />
                </Form.Group>
                
                <Form.Group className="mb-3">
                  <Form.Label>Item Image</Form.Label>
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                  />
                  <div className="mt-2">
                    {imagePreview ? (
                      <img 
                        src={imagePreview} 
                        alt="Preview" 
                        style={{ maxWidth: '100%', maxHeight: '150px' }}
                      />
                    ) : (
                      <p className="text-muted">No image selected</p>
                    )}
                  </div>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Saving...' : modalMode === 'add' ? 'Add Item' : 'Update Item'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
};

export default MenuManagement;
