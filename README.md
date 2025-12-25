# SecureAccess - University Access Control System

A comprehensive access control system designed for university environments, featuring role-based access control, multi-factor authentication, and audit logging.

## 🏗️ Architecture

This project consists of two main components:

### Backend (secureaccess-backend/)
- **Framework**: Node.js with Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT tokens with TOTP support
- **Authorization**: Role-Based Access Control (RBAC)
- **Security**: Rate limiting, encryption, and audit logging

### Frontend (secureaccess-frontend/)
- **Framework**: React with Vite
- **Styling**: Custom CSS with modern design
- **State Management**: React Context
- **API Integration**: Axios with interceptors

## 🚀 Features

### 🔐 Security Features
- User registration and authentication
- Email verification
- JWT token management with refresh
- TOTP (Time-based One-Time Password) support
- Role-based access control
- Password policy enforcement
- Rate limiting and security middleware

### 👥 User Management
- User profiles and password changes
- Admin user management interface
- User labeling and categorization
- Audit logging for all actions

### 📁 Resource Management
- Hierarchical resource organization
- Permission assignment per resource
- Access control testing interface

### 🖥️ Device Management
- Device registration and tracking
- Device-based access control

## 📋 Prerequisites

- Node.js 16+
- PostgreSQL database
- npm or yarn package manager

## 🛠️ Quick Start

### 1. Clone the Repository
```bash
git clone https://github.com/melat-mekonnen/secure-access.git
cd secure-access
```

### 2. Backend Setup
```bash
cd secureaccess-backend
npm install
# Configure your database in .env file
npm run setup
npm start
```

### 3. Frontend Setup
```bash
cd ../secureaccess-frontend
npm install
npm run dev
```

### 4. Access the Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000

## 📁 Project Structure

```
secure-access/
├── secureaccess-backend/     # Node.js/Express backend
│   ├── src/
│   │   ├── controllers/      # Route controllers
│   │   ├── middleware/       # Authentication & security middleware
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic services
│   │   ├── utils/           # Utility functions
│   │   └── config/          # Configuration files
│   ├── prisma/              # Database schema and migrations
│   └── package.json
├── secureaccess-frontend/    # React frontend
│   ├── src/
│   │   ├── components/      # Reusable React components
│   │   ├── pages/           # Page components
│   │   ├── contexts/        # React contexts
│   │   ├── services/        # API service layer
│   │   └── App.jsx          # Main app component
│   └── package.json
├── ASSIGNMENT_CODE_MAPPING.md # Code assignment documentation
├── QUICK_START.md           # Quick start guide
├── SETUP.md                 # Detailed setup instructions
└── README.md               # This file
```

## 🔧 Configuration

### Backend Environment Variables
Create a `.env` file in `secureaccess-backend/`:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/secureaccess"
JWT_SECRET="your-jwt-secret"
EMAIL_USER="your-email@gmail.com"
EMAIL_PASS="your-email-password"
ENCRYPTION_KEY="your-32-character-encryption-key"
```

### Frontend Environment Variables
Create a `.env` file in `secureaccess-frontend/`:
```env
VITE_API_URL=http://localhost:4000/api
```

## 🧪 Testing

### Backend Testing
```bash
cd secureaccess-backend
npm test
```

### Frontend Testing
```bash
cd secureaccess-frontend
npm test
```

## 📚 API Documentation

The backend provides a RESTful API with the following main endpoints:

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/users` - Get users (admin only)
- `GET /api/resources` - Get resources
- `POST /api/access-test` - Test access permissions

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 👥 Authors

- **Melat Mekonnen** - *Initial work*

## 🙏 Acknowledgments

- Built for university access control requirements
- Implements industry-standard security practices
- Designed with scalability and maintainability in mind
