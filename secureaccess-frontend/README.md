# SecureAccess Frontend

Modern React frontend for the SecureAccess University Access Control System.

## Features

- 🔐 User Authentication (Login/Register)
- 📧 Email Verification
- 👤 User Profile Management
- 🔑 Password Change
- 👥 User Management (Admin)
- 📁 Resource Management
- 🖥️ Device Management (Admin)
- 🎨 Modern, Responsive UI

## Getting Started

### Prerequisites

- Node.js 16+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file (optional):
```env
VITE_API_URL=http://localhost:4000/api
```

### Running the Application

1. Start the development server:
```bash
npm run dev
```

2. Open your browser and navigate to `http://localhost:3000`

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Project Structure

```
src/
├── components/     # Reusable components
├── contexts/       # React contexts (Auth)
├── pages/          # Page components
├── services/       # API service layer
├── App.jsx         # Main app component
├── main.jsx        # Entry point
└── index.css       # Global styles
```

## API Integration

The frontend communicates with the backend API running on `http://localhost:4000` by default. Make sure the backend server is running before starting the frontend.

## Features Overview

### Authentication
- User registration with password policy validation
- Login with optional TOTP support
- JWT token management with automatic refresh
- Email verification flow

### Dashboard
- User information display
- Quick access to all features
- Admin statistics (for admin users)

### Profile Management
- View user information
- Change password
- Resend verification email

### Admin Features
- User list and management
- Update user labels
- View audit logs
- Device management
- Resource management

## Development Notes

- The frontend uses React Router for navigation
- Authentication state is managed via React Context
- API calls are handled through axios with interceptors for token management
- The UI uses custom CSS with a modern gradient design








