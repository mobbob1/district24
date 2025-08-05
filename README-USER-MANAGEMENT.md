# District 24 Restaurant App - User Management System

This document provides an overview of the user management system implementation for the District 24 Restaurant App.

## Features

- **User Authentication**: Secure login with JWT token-based authentication
- **Role-Based Access Control**: Different permission levels for admin, manager, and attendant roles
- **User Management Interface**: Admin interface for creating, editing, and deleting user accounts
- **Password Management**: Secure password hashing and reset functionality

## Database Structure

The user management system uses a single table:

### Users Table

```sql
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL UNIQUE,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('admin','manager','attendant') NOT NULL DEFAULT 'attendant',
  `status` enum('active','inactive','suspended') NOT NULL DEFAULT 'active',
  `profile_image` varchar(255) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
)
```

## Backend API Endpoints

### Authentication Endpoints

- **POST /api_auth.php?endpoint=login**: Authenticate user and get JWT token
  - Request: `{ "username": "admin", "password": "admin123" }`
  - Response: `{ "success": true, "data": { "user": {...}, "token": "..." } }`

- **GET /api_auth.php?endpoint=verify**: Verify JWT token and get user data
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "success": true, "data": { "user": {...} } }`

### User Management Endpoints

- **GET /api_users.php**: Get all users
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "success": true, "users": [...] }`

- **GET /api_users.php?id=<id>**: Get user by ID
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "success": true, "data": {...} }`

- **POST /api_users.php**: Create new user
  - Headers: `Authorization: Bearer <token>`
  - Request: `{ "username": "...", "password": "...", "full_name": "...", "email": "...", "role": "..." }`
  - Response: `{ "success": true, "message": "User created successfully", "user_id": 123 }`

- **PUT /api_users.php?id=<id>**: Update user
  - Headers: `Authorization: Bearer <token>`
  - Request: `{ "full_name": "...", "email": "...", "role": "..." }`
  - Response: `{ "success": true, "message": "User updated successfully" }`

- **PUT /api_users.php?id=<id>&endpoint=reset-password**: Reset user password
  - Headers: `Authorization: Bearer <token>`
  - Request: `{ "password": "..." }`
  - Response: `{ "success": true, "message": "Password reset successfully" }`

- **DELETE /api_users.php?id=<id>**: Delete user
  - Headers: `Authorization: Bearer <token>`
  - Response: `{ "success": true, "message": "User deleted successfully" }`

## Frontend Components

- **Login.js**: User authentication form
- **UserManagement.js**: Admin interface for managing users
- **AuthContext.js**: Context provider for authentication state
- **api.js**: API service for making requests to the backend

## Setup Instructions

1. Run the SQL script to create the users table:
   ```
   mysql -u your_username -p your_database < users_table.sql
   ```

2. Make sure the backend API endpoints are accessible:
   - api_auth.php
   - api_users.php

3. Test the API endpoints using the test script:
   ```
   http://localhost/district24/server/test_user_api.php
   ```

4. Update the frontend API service to use the real backend endpoints:
   - Set `USE_MOCK_API = false` in `api.js`
   - Update the `baseURL` to point to your server

## Default Admin Account

- Username: `admin`
- Password: `admin123`

## Security Considerations

- JWT tokens are valid for 7 days
- Passwords are hashed using PHP's `password_hash()` function
- API endpoints validate user permissions before allowing access
- The main admin account (ID 1) cannot be deleted

## Troubleshooting

If you encounter issues with the user management system:

1. Check that the database connection is properly configured in `db_connect.php`
2. Verify that the JWT secret key is consistent in `api_auth.php`
3. Ensure that CORS headers are properly set for your environment
4. Check browser console for any JavaScript errors
5. Use the test script to verify API functionality
