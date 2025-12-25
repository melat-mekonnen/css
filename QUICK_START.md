# Quick Start Guide - SecureAccess Frontend

## 🚀 Quick Setup (5 minutes)

### Step 1: Install Backend Dependencies
```bash
cd secureaccess-backend
npm install
npm install cors
```

### Step 2: Install Frontend Dependencies
```bash
cd ../secureaccess-frontend
npm install
```

### Step 3: Start Backend Server
```bash
cd ../secureaccess-backend
npm run dev
```
Backend runs on: `http://localhost:4000`

### Step 4: Start Frontend Server (in a new terminal)
```bash
cd secureaccess-frontend
npm run dev
```
Frontend runs on: `http://localhost:3000`

### Step 5: Open Browser
Navigate to: `http://localhost:3000`

## ✨ What You Can Do

### 1. Register a New User
- Go to Register page
- Fill in: Username, Email, Password
- Password requirements: At least 6 characters with uppercase, lowercase, and digit
- Click Register

### 2. Login
- Use your username and password
- TOTP code is optional in development mode
- You'll be redirected to Dashboard

### 3. Explore Features
- **Dashboard**: View your profile and stats
- **Profile**: Change password, resend verification email
- **Resources**: Create and manage resources
- **Users** (Admin only): View all users, update labels, assign roles
- **Devices** (Admin only): Register devices and view logs

## 🎯 Key Features Implemented

✅ User Registration with validation
✅ Login/Logout with JWT tokens
✅ Email Verification flow
✅ Password Change
✅ Profile Management
✅ Resource Management (Create, View, Delete)
✅ User Management (Admin)
✅ Device Management (Admin)
✅ Role Assignment (Admin)
✅ Modern, Responsive UI

## 🔧 Troubleshooting

**CORS Errors?**
- Make sure backend has `cors` package installed
- Check that backend is running on port 4000
- Verify `FRONTEND_URL` in backend `.env` is set to `http://localhost:3000`

**Can't Login?**
- Check browser console for errors
- Verify backend is running
- Make sure you've registered an account first

**API Errors?**
- Check that both servers are running
- Verify database is connected
- Check browser Network tab for API responses

## 📝 Notes

- In development mode, TOTP is optional
- Email verification URLs are shown in development
- CAPTCHA accepts "valid-captcha-token" in development
- Admin features require admin role (use setup:admin script)

## 🎨 UI Features

- Beautiful gradient background
- Responsive design
- Modern card-based layout
- Intuitive navigation
- Error and success messages
- Loading states

Enjoy testing your SecureAccess application! 🎉








