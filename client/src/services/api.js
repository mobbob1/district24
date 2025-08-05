import axios from 'axios';
import mockApi from './mockData';

// Check if we should use mock data (no backend)
const USE_MOCK_API = false; // Set to false to use real backend

// Configure axios defaults
axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost/district24/server';
axios.defaults.headers.common['Content-Type'] = 'application/json';

// Add auth token to requests if available
const token = localStorage.getItem('authToken');
if (token) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}

// Add customer token to requests if available
const customerToken = localStorage.getItem('customer_token');
if (customerToken) {
  axios.defaults.headers.common['Authorization'] = `Bearer ${customerToken}`;
}

// API service that either uses real API calls or mock data
const api = {
  // Auth endpoints
  auth: {
    login: async (credentials) => {
      if (USE_MOCK_API) {
        return mockApi.auth.login(credentials);
      }
      const response = await axios.post('/api_auth.php?endpoint=login', credentials);
      return response.data.data;
    },
    
    getCurrentUser: async () => {
      if (USE_MOCK_API) {
        return mockApi.auth.getCurrentUser();
      }
      const response = await axios.get('/api_auth.php?endpoint=verify');
      return response.data.data.user;
    }
  },
  
  // Customer Auth endpoints
  customerAuth: {
    login: async (credentials) => {
      if (USE_MOCK_API) {
        return mockApi.customerAuth?.login(credentials) || { success: false };
      }
      const response = await axios.post('/api_customer_auth.php?action=login', credentials);
      return response.data;
    },
    
    register: async (customerData) => {
      if (USE_MOCK_API) {
        return mockApi.customerAuth?.register(customerData) || { success: false };
      }
      const response = await axios.post('/api_customer_auth.php?action=register', customerData);
      return response.data;
    },
    
    getProfile: async () => {
      if (USE_MOCK_API) {
        return mockApi.customerAuth?.getProfile() || { success: false };
      }
      const response = await axios.get('/api_customer_auth.php?action=profile');
      return response.data;
    },
    
    resetPasswordRequest: async (data) => {
      if (USE_MOCK_API) {
        return mockApi.customerAuth?.resetPasswordRequest(data) || { success: false };
      }
      const response = await axios.post('/api_customer_auth.php?action=reset_request', data);
      return response.data;
    },
    
    resetPasswordConfirm: async (data) => {
      if (USE_MOCK_API) {
        return mockApi.customerAuth?.resetPasswordConfirm(data) || { success: false };
      }
      const response = await axios.post('/api_customer_auth.php?action=reset_confirm', data);
      return response.data;
    }
  },
  
  // Users endpoints
  users: {
    getAll: async () => {
      if (USE_MOCK_API) {
        return mockApi.users.getAll();
      }
      const response = await axios.get('/api_users.php');
      return response.data.users;
    },
    
    getById: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.users.getById(id);
      }
      const response = await axios.get(`/api_users.php?id=${id}`);
      return response.data.data;
    },
    
    create: async (userData) => {
      if (USE_MOCK_API) {
        return mockApi.users.create(userData);
      }
      const response = await axios.post('/api_users.php', userData);
      return response.data;
    },
    
    update: async (id, userData) => {
      if (USE_MOCK_API) {
        return mockApi.users.update(id, userData);
      }
      const response = await axios.put(`/api_users.php?id=${id}`, userData);
      return response.data;
    },
    
    delete: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.users.delete(id);
      }
      const response = await axios.delete(`/api_users.php?id=${id}`);
      return response.data;
    },
    
    resetPassword: async (id, passwordData) => {
      if (USE_MOCK_API) {
        return mockApi.users.resetPassword(id, passwordData);
      }
      const response = await axios.put(`/api_users.php?id=${id}&endpoint=reset-password`, passwordData);
      return response.data;
    }
  },
  
  // Customers endpoints
  customers: {
    getAll: async () => {
      if (USE_MOCK_API) {
        return mockApi.customers.getAll();
      }
      const response = await axios.get('/api_customers.php');
      return response.data.customers;
    },
    
    getById: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.customers.getById(id);
      }
      const response = await axios.get(`/api_customers.php?id=${id}`);
      return response.data.data;
    },
    
    getCount: async () => {
      if (USE_MOCK_API) {
        return mockApi.customers.getCount();
      }
      const response = await axios.get('/api_customers.php?type=count');
      return response.data;
    },
    
    create: async (customerData) => {
      if (USE_MOCK_API) {
        return mockApi.customers.create(customerData);
      }
      const response = await axios.post('/api_customers.php', customerData);
      return response.data;
    },
    
    update: async (id, customerData) => {
      if (USE_MOCK_API) {
        return mockApi.customers.update(id, customerData);
      }
      const response = await axios.put(`/api_customers.php?id=${id}`, customerData);
      return response.data;
    },
    
    delete: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.customers.delete(id);
      }
      const response = await axios.delete(`/api_customers.php?id=${id}`);
      return response.data;
    },
    
    exportCsv: async () => {
      if (USE_MOCK_API) {
        return mockApi.customers.exportCsv();
      }
      const response = await axios.get('/api_customers.php?type=export');
      return response.data;
    }
  },
  
  // Orders endpoints
  orders: {
    getAll: async () => {
      if (USE_MOCK_API) {
        return mockApi.orders.getAll();
      }
      const response = await axios.get('/api_orders.php');
      return response.data.orders;
    },
    
    getById: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.orders.getById(id);
      }
      const response = await axios.get(`/api_orders.php?id=${id}`);
      return response.data.order;
    },
    
    getByCustomerId: async (customerId) => {
      if (USE_MOCK_API) {
        return mockApi.orders.getByCustomerId(customerId);
      }
      const response = await axios.get(`/api_orders.php?customer_id=${customerId}`);
      return response.data.orders;
    },
    
    create: async (orderData) => {
      if (USE_MOCK_API) {
        return mockApi.orders.create(orderData);
      }
      const response = await axios.post('/api_orders.php', orderData);
      return response.data;
    },
    
    updateStatus: async (id, status) => {
      if (USE_MOCK_API) {
        return mockApi.orders.updateStatus(id, status);
      }
      const response = await axios.put(`/api_orders.php?id=${id}`, { status });
      return response.data;
    },
    
    getStats: async () => {
      if (USE_MOCK_API) {
        return mockApi.orders.getStats();
      }
      const response = await axios.get('/api_orders.php?type=stats');
      return response.data;
    },
    
    getRecentOrders: async () => {
      if (USE_MOCK_API) {
        return mockApi.orders.getRecentOrders();
      }
      const response = await axios.get('/api_orders.php?type=recent');
      return response.data;
    }
  },
  
  // Menu endpoints
  menu: {
    getCategories: async () => {
      if (USE_MOCK_API) {
        return mockApi.menu.getCategories();
      }
      const response = await axios.get('/api_menu.php?type=categories');
      return response.data.categories;
    },
    
    getItems: async () => {
      if (USE_MOCK_API) {
        return mockApi.menu.getItems();
      }
      const response = await axios.get('/api_menu.php?type=items');
      return response.data.items;
    },
    
    getItemsByCategory: async (categoryId) => {
      if (USE_MOCK_API) {
        return mockApi.menu.getItemsByCategory(categoryId);
      }
      const response = await axios.get(`/api_menu.php?type=items&category_id=${categoryId}`);
      return response.data.items;
    },
    
    createCategory: async (categoryData) => {
      if (USE_MOCK_API) {
        return mockApi.menu.createCategory(categoryData);
      }
      const response = await axios.post('/api_menu.php?type=categories', categoryData);
      return response.data;
    },
    
    createItem: async (itemData) => {
      if (USE_MOCK_API) {
        return mockApi.menu.createItem(itemData);
      }
      const response = await axios.post('/api_menu.php?type=items', itemData);
      return response.data;
    },
    
    updateItem: async (id, itemData) => {
      if (USE_MOCK_API) {
        return mockApi.menu.updateItem(id, itemData);
      }
      const response = await axios.put(`/api_menu.php?type=items&id=${id}`, itemData);
      return response.data;
    },
    
    deleteItem: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.menu.deleteItem(id);
      }
      const response = await axios.delete(`/api_menu.php?type=items&id=${id}`);
      return response.data;
    },
    
    toggleAvailability: async (id) => {
      if (USE_MOCK_API) {
        return mockApi.menu.toggleAvailability(id);
      }
      const response = await axios.put(`/api_menu.php?type=items&id=${id}&endpoint=toggle-availability`);
      return response.data;
    }
  },
  
  // Communications endpoints
  communications: {
    sendSms: async (data) => {
      if (USE_MOCK_API) {
        return mockApi.communications.sendSms(data);
      }
      const response = await axios.post('/api_sms.php', data);
      return response.data;
    },
    
    getSmsHistory: async () => {
      if (USE_MOCK_API) {
        return mockApi.communications.getSmsHistory();
      }
      const response = await axios.get('/api_sms.php');
      return response.data;
    },
    
    getSmsTemplates: async () => {
      if (USE_MOCK_API) {
        return mockApi.communications.getSmsTemplates();
      }
      const response = await axios.get('/api_sms.php?type=templates');
      return response.data;
    },
    
    sendEmail: async (data) => {
      if (USE_MOCK_API) {
        return mockApi.communications.sendEmail(data);
      }
      const response = await axios.post('/communications/email', data);
      return response.data;
    }
  },
  
  // Settings endpoints
  settings: {
    getUserProfile: async () => {
      if (USE_MOCK_API) {
        return mockApi.settings.getUserProfile();
      }
      const response = await axios.get('/api_settings.php?type=profile');
      return response.data.data;
    },
    
    updateUserProfile: async (profileData) => {
      if (USE_MOCK_API) {
        return mockApi.settings.updateUserProfile(profileData);
      }
      const response = await axios.put('/api_settings.php?type=profile', profileData);
      return response.data;
    },
    
    changePassword: async (passwordData) => {
      if (USE_MOCK_API) {
        return mockApi.settings.changePassword(passwordData);
      }
      const response = await axios.post('/api_settings.php?type=change-password', passwordData);
      return response.data;
    },
    
    getNotificationPreferences: async () => {
      if (USE_MOCK_API) {
        return mockApi.settings.getNotificationPreferences();
      }
      const response = await axios.get('/api_settings.php?type=notifications');
      return response.data;
    },
    
    updateNotificationPreferences: async (preferences) => {
      if (USE_MOCK_API) {
        return mockApi.settings.updateNotificationPreferences(preferences);
      }
      const response = await axios.put('/api_settings.php?type=notifications', preferences);
      return response.data;
    }
  },
  
  // Dashboard endpoints
  dashboard: {
    getCustomerCount: async () => {
      if (USE_MOCK_API) {
        return mockApi.dashboard.getCustomerCount();
      }
      const response = await axios.get('/api_dashboard.php?type=customer-count');
      return response.data;
    },
    
    getOrderStats: async () => {
      if (USE_MOCK_API) {
        return mockApi.dashboard.getOrderStats();
      }
      const response = await axios.get('/api_dashboard.php?type=order-stats');
      return response.data;
    },
    
    getRecentOrders: async () => {
      if (USE_MOCK_API) {
        return mockApi.dashboard.getRecentOrders();
      }
      const response = await axios.get('/api_dashboard.php?type=recent-orders');
      return response.data;
    }
  }
};

// Interceptor to set auth token for all requests
axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
