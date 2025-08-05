# District 24 Restaurant App

A responsive web application for District 24 Restaurant to collect customer data, track order times, and communicate with customers via SMS/email.

## Features

- Customer data collection (Name, Location, Phone, Email, Age Range)
- Order time tracking (order placed time vs. delivery time)
- Bulk SMS/Email functionality for customer communication
- Responsive design for all screen sizes
- Admin dashboard for data management

## Technology Stack

- Frontend: React.js with Bootstrap for responsive design
- Backend: Node.js with Express.js
- Database: MySQL
- SMS Integration: Twilio API
- Email Integration: Nodemailer

## Installation

1. Clone the repository
2. Install backend dependencies:
   ```
   cd server
   npm install
   ```
3. Install frontend dependencies:
   ```
   cd client
   npm install
   ```
4. Set up the database using the SQL scripts in the `database` folder
5. Configure environment variables (see `.env.example` files)
6. Start the development servers:
   ```
   # Start backend server
   cd server
   npm run dev
   
   # Start frontend server
   cd client
   npm start
   ```

## Project Structure

```
district24/
├── client/               # React frontend
├── server/               # Node.js backend
├── database/             # Database scripts
└── README.md             # This file
```

## License

All rights reserved. District 24 Restaurant, 2025.
