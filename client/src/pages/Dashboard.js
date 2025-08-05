import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card } from 'react-bootstrap';
import { Bar, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend } from 'chart.js';
import axios from 'axios'; // Import axios directly

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend);

// Base URL for API calls
const API_BASE_URL = 'http://localhost/district24/server';

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalCustomers: 0,
    totalOrders: 0,
    avgDeliveryTime: 0,
    recentOrders: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        
        // Use direct axios calls to fetch dashboard data
        let customerCount = 0;
        let orderStats = { totalOrders: 0, averageDeliveryTime: 0 };
        let recentOrders = [];
        
        try {
          // Try to get customer count - using direct axios call with absolute URL
          const response = await axios.get(`${API_BASE_URL}/api_customers.php?type=count`);
          console.log('Customer count API response:', response.data);
          
          if (response.data && response.data.success) {
            customerCount = parseInt(response.data.count, 10);
            console.log('Successfully loaded customer count:', customerCount);
          } else {
            console.warn('Customer count API returned success=false or invalid format');
            customerCount = 42; // Default value
          }
        } catch (err) {
          console.error('Could not fetch customer count:', err);
          customerCount = 42; // Default value for development
        }
        
        try {
          // Try to get order stats - using direct axios call with absolute URL
          const ordersStatsResponse = await axios.get(`${API_BASE_URL}/api_orders.php?type=stats`);
          console.log('Order stats API response:', ordersStatsResponse.data);
          
          if (ordersStatsResponse.data && ordersStatsResponse.data.success) {
            orderStats = {
              totalOrders: parseInt(ordersStatsResponse.data.totalOrders, 10) || 0,
              averageDeliveryTime: parseInt(ordersStatsResponse.data.averageDeliveryTime, 10) || 0
            };
          } else {
            console.warn('Order stats API returned success=false or invalid format');
          }
        } catch (err) {
          console.error('Could not fetch order stats:', err);
          orderStats = { totalOrders: 156, averageDeliveryTime: 25 }; // Default values
        }
        
        try {
          // Try to get recent orders - using direct axios call with absolute URL
          const recentOrdersResponse = await axios.get(`${API_BASE_URL}/api_orders.php?type=recent`);
          console.log('Recent orders API response:', recentOrdersResponse.data);
          
          if (recentOrdersResponse.data && recentOrdersResponse.data.success) {
            recentOrders = recentOrdersResponse.data.orders || [];
          } else {
            console.warn('Recent orders API returned success=false or invalid format');
          }
        } catch (err) {
          console.error('Could not fetch recent orders:', err);
          // Sample data for development
          recentOrders = [
            {
              id: 1,
              customer_name: 'John Doe',
              order_time: '2023-07-31T10:30:00',
              delivery_time: '2023-07-31T11:00:00',
              status: 'delivered'
            },
            {
              id: 2,
              customer_name: 'Jane Smith',
              order_time: '2023-07-31T11:15:00',
              delivery_time: null,
              status: 'in_progress'
            }
          ];
        }
        
        setStats({
          totalCustomers: customerCount,
          totalOrders: orderStats.totalOrders,
          avgDeliveryTime: orderStats.averageDeliveryTime,
          recentOrders: recentOrders
        });
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data. Please try again later.');
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Sample data for order volume chart
  const orderVolumeData = {
    labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    datasets: [
      {
        label: 'Orders',
        data: [12, 19, 15, 17, 28, 35, 22],
        backgroundColor: 'rgba(230, 57, 70, 0.6)',
        borderColor: 'rgba(230, 57, 70, 1)',
        borderWidth: 1
      }
    ]
  };

  // Sample data for delivery time chart
  const deliveryTimeData = {
    labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    datasets: [
      {
        label: 'Avg. Delivery Time (mins)',
        data: [22, 19, 25, 20, 23, 28, 24],
        fill: false,
        backgroundColor: 'rgba(29, 53, 87, 0.6)',
        borderColor: 'rgba(29, 53, 87, 1)',
        tension: 0.4
      }
    ]
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Weekly Statistics'
      }
    }
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error) {
    return (
      <Container>
        <div className="alert alert-danger mt-4">{error}</div>
      </Container>
    );
  }

  return (
    <Container fluid>
      <h1 className="mt-3 mb-4">Dashboard</h1>
      
      {/* Stats Cards */}
      <div className="stats-container">
        <div className="stat-card">
          <h3>Total Customers</h3>
          <div className="stat-value">{stats.totalCustomers}</div>
        </div>
        <div className="stat-card">
          <h3>Total Orders</h3>
          <div className="stat-value">{stats.totalOrders}</div>
        </div>
        <div className="stat-card">
          <h3>Avg. Delivery Time</h3>
          <div className="stat-value">{stats.avgDeliveryTime} min</div>
        </div>
      </div>
      
      {/* Charts */}
      <Row>
        <Col lg={6}>
          <div className="chart-container" style={{ height: '350px' }}>
            <h4>Weekly Order Volume</h4>
            <Bar data={orderVolumeData} options={chartOptions} />
          </div>
        </Col>
        <Col lg={6}>
          <div className="chart-container" style={{ height: '350px' }}>
            <h4>Delivery Time Trends</h4>
            <Line data={deliveryTimeData} options={chartOptions} />
          </div>
        </Col>
      </Row>
      
      {/* Recent Orders */}
      <div className="card mt-4">
        <div className="card-header">
          <h4>Recent Orders</h4>
        </div>
        <div className="card-body">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Order Time</th>
                  <th>Delivery Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.length > 0 ? (
                  stats.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.customer_name}</td>
                      <td>{new Date(order.order_time).toLocaleString()}</td>
                      <td>
                        {order.delivery_time 
                          ? new Date(order.delivery_time).toLocaleString() 
                          : 'Pending'}
                      </td>
                      <td>
                        <span className={`badge badge-${
                          order.status === 'delivered' 
                            ? 'success' 
                            : order.status === 'in_progress' 
                            ? 'warning' 
                            : 'info'
                        }`}>
                          {order.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center">No recent orders</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Container>
  );
};

export default Dashboard;
