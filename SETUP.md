# SecureAccess - Complete Setup Guide

This guide will help you set up both the backend and frontend for the SecureAccess application.

## Prerequisites

- Node.js 16+ and npm
- PostgreSQL database (or your configured database)
- Git

## Backend Setup

1. Navigate to the backend directory:
```bash
cd secureaccess-backend
```

2. Install dependencies:
```bash
npm install
```

3. Install CORS package (if not already installed):
```bash
npm install cors
```

4. Set up your environment variables in `.env`:
```env
DATABASE_URL="your_database_url"
JWT_SECRET="your_jwt_secret"
REFRESH_SECRET="your_refresh_secret"
PORT=4000
FRONTEND_URL=http://localhost:3000
```

5. Set up the database:
```bash
npm run prisma:generate
npm run prisma:migrate
```

6. (Optional) Create an admin user:
```bash
npm run setup:admin
```

7. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:4000`

## Frontend Setup

1. Navigate to the frontend directory:
```bash
cd secureaccess-frontend
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Create a `.env` file:
```env
VITE_API_URL=http://localhost:4000/api
```

4. Start the frontend development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Testing the Application

1. Open your browser and go to `http://localhost:3000`

2. Register a new account:
   - Click "Register"
   - Fill in the form (username, email, password)
   - Password must contain: uppercase, lowercase, and digit
   - Click "Register"

3. Verify your email (in development mode, you'll see the verification URL)

4. Login:
   - Use your username and password
   - TOTP is optional in development mode

5. Explore the features:
   - Dashboard: View your profile and quick stats
   - Profile: Change password, resend verification email
   - Resources: Create and manage resources
   - Users (Admin): View and manage users
   - Devices (Admin): Register and manage devices

## Features Available

### For All Users:
- ✅ User Registration
- ✅ Login/Logout
- ✅ Email Verification
- ✅ Password Change
- ✅ Profile Management
- ✅ Resource Management

### For Admin Users:
- ✅ User List and Management
- ✅ Update User Labels
- ✅ View Audit Logs
- ✅ Device Registration
- ✅ View Device Logs

## Troubleshooting

### CORS Errors
If you see CORS errors, make sure:
- The backend has CORS enabled (already configured)
- The `FRONTEND_URL` in backend `.env` matches your frontend URL
- Both servers are running

### Authentication Issues
- Make sure tokens are being stored in localStorage
- Check browser console for errors
- Verify backend is running and accessible

### Database Issues
- Ensure PostgreSQL is running
- Check your `DATABASE_URL` in `.env`
- Run migrations: `npm run prisma:migrate`

## Production Build

### Frontend:
```bash
cd secureaccess-frontend
npm run build
```

### Backend:
```bash
cd secureaccess-backend
npm start
```

## Notes

- In development mode, TOTP is optional for easier testing
- Email verification URLs are shown in development mode
- CAPTCHA validation accepts "valid-captcha-token" in development
- Make sure both servers are running simultaneously for full functionality








