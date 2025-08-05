// Mock data for District 24 Restaurant App
// This file provides mock data to simulate API responses when no backend is available

// Mock users data
const users = [
  {
    id: 1,
    username: 'admin',
    full_name: 'Admin User',
    email: 'admin@district24.com',
    phone: '555-123-4567',
    role: 'admin',
    created_at: '2025-01-01T00:00:00.000Z'
  },
  {
    id: 2,
    username: 'attendant1',
    full_name: 'John Doe',
    email: 'john@district24.com',
    phone: '555-234-5678',
    role: 'attendant',
    created_at: '2025-01-02T00:00:00.000Z'
  },
  {
    id: 3,
    username: 'attendant2',
    full_name: 'Jane Smith',
    email: 'jane@district24.com',
    phone: '555-345-6789',
    role: 'attendant',
    created_at: '2025-01-03T00:00:00.000Z'
  }
];

// Mock customers data
const customers = [
  {
    id: 1,
    name: 'Michael Johnson',
    phone: '555-111-2222',
    email: 'michael@example.com',
    location: 'Downtown',
    age_range: '25-34',
    registration_date: '2025-02-01T00:00:00.000Z'
  },
  {
    id: 2,
    name: 'Sarah Williams',
    phone: '555-222-3333',
    email: 'sarah@example.com',
    location: 'Uptown',
    age_range: '35-44',
    registration_date: '2025-02-05T00:00:00.000Z'
  },
  {
    id: 3,
    name: 'David Brown',
    phone: '555-333-4444',
    email: 'david@example.com',
    location: 'Midtown',
    age_range: '18-24',
    registration_date: '2025-02-10T00:00:00.000Z'
  },
  {
    id: 4,
    name: 'Emily Davis',
    phone: '555-444-5555',
    email: 'emily@example.com',
    location: 'Westside',
    age_range: '45-54',
    registration_date: '2025-02-15T00:00:00.000Z'
  },
  {
    id: 5,
    name: 'Robert Wilson',
    phone: '555-555-6666',
    email: 'robert@example.com',
    location: 'Eastside',
    age_range: '25-34',
    registration_date: '2025-02-20T00:00:00.000Z'
  }
];

// Mock orders data
const orders = [
  {
    id: 1,
    customer_id: 1,
    order_time: '2025-03-01T12:30:00.000Z',
    delivery_time: '2025-03-01T13:15:00.000Z',
    status: 'completed',
    items: [
      { name: 'Burger', quantity: 2, price: 12.99 },
      { name: 'Fries', quantity: 1, price: 4.99 }
    ],
    total: 30.97
  },
  {
    id: 2,
    customer_id: 2,
    order_time: '2025-03-02T18:45:00.000Z',
    delivery_time: '2025-03-02T19:30:00.000Z',
    status: 'completed',
    items: [
      { name: 'Pizza', quantity: 1, price: 14.99 },
      { name: 'Salad', quantity: 1, price: 8.99 }
    ],
    total: 23.98
  },
  {
    id: 3,
    customer_id: 3,
    order_time: '2025-03-03T20:15:00.000Z',
    delivery_time: null,
    status: 'in-progress',
    items: [
      { name: 'Pasta', quantity: 2, price: 13.99 },
      { name: 'Garlic Bread', quantity: 1, price: 5.99 }
    ],
    total: 33.97
  },
  {
    id: 4,
    customer_id: 4,
    order_time: '2025-03-04T19:00:00.000Z',
    delivery_time: null,
    status: 'pending',
    items: [
      { name: 'Steak', quantity: 1, price: 24.99 },
      { name: 'Mashed Potatoes', quantity: 1, price: 6.99 }
    ],
    total: 31.98
  },
  {
    id: 5,
    customer_id: 5,
    order_time: '2025-03-05T13:30:00.000Z',
    delivery_time: '2025-03-05T14:15:00.000Z',
    status: 'completed',
    items: [
      { name: 'Sandwich', quantity: 2, price: 9.99 },
      { name: 'Soup', quantity: 2, price: 6.99 }
    ],
    total: 33.96
  }
];

// Mock menu categories
const menuCategories = [
  { id: 1, name: 'Appetizers' },
  { id: 2, name: 'Main Courses' },
  { id: 3, name: 'Desserts' },
  { id: 4, name: 'Beverages' }
];

// Mock menu items
const menuItems = [
  {
    id: 1,
    name: 'Mozzarella Sticks',
    description: 'Breaded mozzarella sticks served with marinara sauce',
    price: 8.99,
    category_id: 1,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 2,
    name: 'Chicken Wings',
    description: 'Spicy buffalo wings served with blue cheese dressing',
    price: 10.99,
    category_id: 1,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 3,
    name: 'Burger',
    description: 'Classic beef burger with lettuce, tomato, and special sauce',
    price: 12.99,
    category_id: 2,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 4,
    name: 'Steak',
    description: 'Grilled ribeye steak with herb butter',
    price: 24.99,
    category_id: 2,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 5,
    name: 'Cheesecake',
    description: 'New York style cheesecake with berry compote',
    price: 7.99,
    category_id: 3,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 6,
    name: 'Chocolate Cake',
    description: 'Rich chocolate layer cake with ganache frosting',
    price: 6.99,
    category_id: 3,
    available: false,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 7,
    name: 'Soda',
    description: 'Assorted soft drinks',
    price: 2.99,
    category_id: 4,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  },
  {
    id: 8,
    name: 'Coffee',
    description: 'Freshly brewed coffee',
    price: 3.49,
    category_id: 4,
    available: true,
    image_url: 'https://via.placeholder.com/150'
  }
];

// Mock stats for dashboard
const stats = {
  totalCustomers: 156,
  totalOrders: 423,
  averageDeliveryTime: 42, // minutes
  revenueToday: 1245.67,
  pendingOrders: 8,
  completedOrdersToday: 37
};

// Helper function to simulate API delay
const delay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Mock API service
const mockApi = {
  // Auth endpoints
  auth: {
    login: async (credentials) => {
      await delay();
      
      // Check credentials
      if (credentials.username === 'admin' && credentials.password === 'password123') {
        return {
          token: 'mock-jwt-token-admin',
          user: users.find(u => u.username === 'admin')
        };
      } else if (credentials.username === 'attendant' && credentials.password === 'password123') {
        return {
          token: 'mock-jwt-token-attendant',
          user: users.find(u => u.username === 'attendant1')
        };
      }
      
      throw new Error('Invalid credentials');
    },
    
    getCurrentUser: async () => {
      await delay();
      const token = localStorage.getItem('authToken');
      
      if (token === 'mock-jwt-token-admin') {
        return users.find(u => u.username === 'admin');
      } else if (token === 'mock-jwt-token-attendant') {
        return users.find(u => u.username === 'attendant1');
      }
      
      throw new Error('Not authenticated');
    }
  },
  
  // Users endpoints
  users: {
    getAll: async () => {
      await delay();
      return [...users];
    },
    
    getById: async (id) => {
      await delay();
      const user = users.find(u => u.id === id);
      if (!user) throw new Error('User not found');
      return { ...user };
    },
    
    create: async (userData) => {
      await delay();
      const newUser = {
        id: users.length + 1,
        ...userData,
        created_at: new Date().toISOString()
      };
      users.push(newUser);
      return { ...newUser };
    },
    
    update: async (id, userData) => {
      await delay();
      const index = users.findIndex(u => u.id === id);
      if (index === -1) throw new Error('User not found');
      
      users[index] = { ...users[index], ...userData };
      return { ...users[index] };
    },
    
    delete: async (id) => {
      await delay();
      const index = users.findIndex(u => u.id === id);
      if (index === -1) throw new Error('User not found');
      
      const deletedUser = users.splice(index, 1)[0];
      return { ...deletedUser };
    },
    
    resetPassword: async (id, passwordData) => {
      await delay();
      const user = users.find(u => u.id === id);
      if (!user) throw new Error('User not found');
      
      return { success: true };
    }
  },
  
  // Customers endpoints
  customers: {
    getAll: async () => {
      await delay();
      return [...customers];
    },
    
    getById: async (id) => {
      await delay();
      const customer = customers.find(c => c.id === id);
      if (!customer) throw new Error('Customer not found');
      return { ...customer };
    },
    
    create: async (customerData) => {
      await delay();
      const newCustomer = {
        id: customers.length + 1,
        ...customerData,
        registration_date: new Date().toISOString()
      };
      customers.push(newCustomer);
      return { ...newCustomer };
    },
    
    update: async (id, customerData) => {
      await delay();
      const index = customers.findIndex(c => c.id === id);
      if (index === -1) throw new Error('Customer not found');
      
      customers[index] = { ...customers[index], ...customerData };
      return { ...customers[index] };
    },
    
    delete: async (id) => {
      await delay();
      const index = customers.findIndex(c => c.id === id);
      if (index === -1) throw new Error('Customer not found');
      
      const deletedCustomer = customers.splice(index, 1)[0];
      return { ...deletedCustomer };
    },
    
    exportCsv: async () => {
      await delay();
      // In a real implementation, this would return a CSV file
      // For mock purposes, we'll just return a success message
      return { success: true, message: 'CSV export successful' };
    }
  },
  
  // Orders endpoints
  orders: {
    getAll: async () => {
      await delay();
      return [...orders];
    },
    
    getById: async (id) => {
      await delay();
      const order = orders.find(o => o.id === id);
      if (!order) throw new Error('Order not found');
      return { ...order };
    },
    
    getByCustomerId: async (customerId) => {
      await delay();
      return orders.filter(o => o.customer_id === customerId);
    },
    
    create: async (orderData) => {
      await delay();
      const newOrder = {
        id: orders.length + 1,
        ...orderData,
        order_time: new Date().toISOString(),
        status: 'pending'
      };
      orders.push(newOrder);
      return { ...newOrder };
    },
    
    updateStatus: async (id, status) => {
      await delay();
      const index = orders.findIndex(o => o.id === id);
      if (index === -1) throw new Error('Order not found');
      
      orders[index].status = status;
      if (status === 'completed' && !orders[index].delivery_time) {
        orders[index].delivery_time = new Date().toISOString();
      }
      
      return { ...orders[index] };
    },
    
    getStats: async () => {
      await delay();
      return { ...stats };
    }
  },
  
  // Menu endpoints
  menu: {
    getCategories: async () => {
      await delay();
      return [...menuCategories];
    },
    
    getItems: async () => {
      await delay();
      return [...menuItems];
    },
    
    getItemsByCategory: async (categoryId) => {
      await delay();
      return menuItems.filter(item => item.category_id === categoryId);
    },
    
    createCategory: async (categoryData) => {
      await delay();
      const newCategory = {
        id: menuCategories.length + 1,
        ...categoryData
      };
      menuCategories.push(newCategory);
      return { ...newCategory };
    },
    
    createItem: async (itemData) => {
      await delay();
      const newItem = {
        id: menuItems.length + 1,
        ...itemData,
        available: true
      };
      menuItems.push(newItem);
      return { ...newItem };
    },
    
    updateItem: async (id, itemData) => {
      await delay();
      const index = menuItems.findIndex(item => item.id === id);
      if (index === -1) throw new Error('Menu item not found');
      
      menuItems[index] = { ...menuItems[index], ...itemData };
      return { ...menuItems[index] };
    },
    
    deleteItem: async (id) => {
      await delay();
      const index = menuItems.findIndex(item => item.id === id);
      if (index === -1) throw new Error('Menu item not found');
      
      const deletedItem = menuItems.splice(index, 1)[0];
      return { ...deletedItem };
    },
    
    toggleAvailability: async (id) => {
      await delay();
      const index = menuItems.findIndex(item => item.id === id);
      if (index === -1) throw new Error('Menu item not found');
      
      menuItems[index].available = !menuItems[index].available;
      return { ...menuItems[index] };
    }
  },
  
  // Communications endpoints
  communications: {
    sendSms: async (data) => {
      await delay();
      return { success: true, recipients: data.recipients.length, message: 'SMS sent successfully' };
    },
    
    sendEmail: async (data) => {
      await delay();
      return { success: true, recipients: data.recipients.length, message: 'Email sent successfully' };
    }
  },
  
  // Settings endpoints
  settings: {
    getUserProfile: async () => {
      await delay();
      const token = localStorage.getItem('authToken');
      
      if (token === 'mock-jwt-token-admin') {
        return users.find(u => u.username === 'admin');
      } else if (token === 'mock-jwt-token-attendant') {
        return users.find(u => u.username === 'attendant1');
      }
      
      throw new Error('Not authenticated');
    },
    
    updateUserProfile: async (profileData) => {
      await delay();
      const token = localStorage.getItem('authToken');
      let user;
      
      if (token === 'mock-jwt-token-admin') {
        user = users.find(u => u.username === 'admin');
      } else if (token === 'mock-jwt-token-attendant') {
        user = users.find(u => u.username === 'attendant1');
      } else {
        throw new Error('Not authenticated');
      }
      
      Object.assign(user, profileData);
      return { ...user };
    },
    
    changePassword: async (passwordData) => {
      await delay();
      return { success: true, message: 'Password changed successfully' };
    },
    
    getNotificationPreferences: async () => {
      await delay();
      return {
        email_notifications: true,
        sms_notifications: true,
        order_updates: true,
        promotional_messages: false
      };
    },
    
    updateNotificationPreferences: async (preferences) => {
      await delay();
      return { ...preferences, success: true };
    }
  }
};

export default mockApi;
