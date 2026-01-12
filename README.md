# MERN Stack Workflow Management System

A production-ready workflow-driven system for managing user requests with dynamic approval flows, state transitions, role-based permissions, and comprehensive audit tracking. Built for MERN Stack Senior Level Technical Assignment.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Architecture Decisions](#architecture-decisions)
- [API Documentation](#api-documentation)
- [Workflow Explanation](#workflow-explanation)
- [Security Features](#security-features)
- [Testing](#testing)
- [Deployment](#deployment)
- [Contributing](#contributing)

## 🎯 Overview

This system implements a complete workflow management solution where employees can create requests (Leave, Expense, Access) that flow through configurable approval processes. The system features:

- **Dynamic Approval Flows**: Approval rules stored in database, not hardcoded
- **Role-Based Access Control**: Three-tier permission system (Admin, Manager, Employee)
- **State Machine**: Strict state transitions with validation
- **Audit Trail**: Complete logging of all system actions
- **JWT Authentication**: Secure token-based auth with refresh token rotation

## Features

### ✅ Authentication & Authorization
- User registration & login
- JWT-based authentication with access + refresh tokens
- Refresh token rotation
- Role-based route protection
- Immediate access denial for blocked users

### ✅ User Management (CRUD + RBAC)
- Create, read, update, and soft delete users
- Role-based access control:
  - **ADMIN**: Full system access
  - **MANAGER**: Can view and manage assigned employees
  - **EMPLOYEE**: Can view only their own profile
- Assign roles (Admin only)

### ✅ Request Management (CRUD + Workflow)
- Three request types: Leave, Expense, Access
- Request states: DRAFT → SUBMITTED → PENDING_APPROVAL → APPROVED/REJECTED → CANCELLED
- Requests editable only in DRAFT state
- Soft delete allowed only before SUBMITTED
- Employees can access only their own requests

### ✅ State Transition API
- Validates current state, requested transition, user role & permissions
- Rejects invalid transitions
- Atomic state changes using MongoDB transactions

### ✅ Dynamic Approval Flow Engine
- Configurable approval flows (not hardcoded)
- Example rules:
  - Expense > ₹5000 → Manager + Finance approval
  - Expense ≤ ₹5000 → Manager approval only
- Determines next approver dynamically
- Tracks approval order
- Skips unnecessary approvals

### ✅ Approval Actions
- Approve/reject requests
- Only assigned approver can act
- One-time action (prevents duplicate approvals)
- Handles concurrent approvals safely
- Uses MongoDB transactions

### ✅ Audit Logs
- Records all significant actions
- Tracks: who, what, previous state → new state, timestamp
- Accessible only by Admin
- Filterable & paginated

## Tech Stack

### Backend
- Node.js
- Express.js
- MongoDB (Mongoose)
- JWT (jsonwebtoken)
- bcryptjs
- express-validator

### Frontend
- React 18 (Hooks)
- React Router DOM
- Material-UI (MUI)
- Axios
- Vite

## Project Structure

```
.
├── backend/
│   ├── models/          # MongoDB models
│   │   ├── User.js
│   │   ├── Request.js
│   │   ├── ApprovalFlow.js
│   │   ├── ApprovalAction.js
│   │   ├── AuditLog.js
│   │   └── RefreshToken.js
│   ├── routes/          # API routes
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── requests.js
│   │   └── audit.js
│   ├── middleware/      # Express middleware
│   │   ├── auth.js
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── services/        # Business logic
│   │   ├── approvalFlowService.js
│   │   └── stateTransitionService.js
│   ├── utils/           # Utility functions
│   │   ├── generateToken.js
│   │   └── auditLogger.js
│   ├── server.js        # Express app entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/        # Page components
│   │   ├── context/      # React context
│   │   ├── utils/        # Utility functions
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/workflow_db
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_REFRESH_SECRET=your_super_secret_refresh_key_change_in_production
JWT_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

5. Start MongoDB (if running locally):
```bash
mongod
```

6. Run the backend:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file (optional, defaults to localhost:5000):
```env
VITE_API_URL=http://localhost:5000/api
```

4. Run the frontend:
```bash
npm run dev
```

The frontend will run on `http://localhost:3000`

## Architecture Decisions

### 1. Authentication Strategy
- **JWT with Refresh Tokens**: Access tokens expire in 15 minutes, refresh tokens in 7 days
- **Token Rotation**: Each refresh generates new tokens and revokes the old refresh token
- **Immediate Blocking**: User status checked on every protected route access

### 2. Role-Based Access Control (RBAC)
- **Three-tier system**: ADMIN, MANAGER, EMPLOYEE
- **Hierarchical permissions**: Admin > Manager > Employee
- **Data filtering**: Queries automatically filtered based on user role

### 3. Request Workflow
- **State Machine**: Strict state transitions enforced
- **Atomic Operations**: MongoDB transactions ensure consistency
- **Soft Deletes**: Records marked as deleted, not physically removed

### 4. Dynamic Approval Flow
- **Configurable Rules**: Approval flows stored in database
- **Condition Evaluation**: Rules evaluated based on request data (e.g., amount)
- **Sequential Approvals**: Approvers processed in order

### 5. Audit Logging
- **Comprehensive Tracking**: All significant actions logged
- **State Changes**: Previous and new states recorded
- **Metadata**: IP address, user agent, timestamps included

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user

### Users
- `GET /api/users` - Get all users (RBAC filtered)
- `GET /api/users/:id` - Get user by ID
- `POST /api/users` - Create user (Admin only)
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Soft delete user (Admin only)
- `PATCH /api/users/:id/role` - Assign role (Admin only)

### Requests
- `GET /api/requests` - Get all requests (RBAC filtered)
- `GET /api/requests/:id` - Get request by ID
- `POST /api/requests` - Create request
- `PUT /api/requests/:id` - Update request (DRAFT only)
- `DELETE /api/requests/:id` - Soft delete request (before SUBMITTED)
- `POST /api/requests/:id/transition` - State transition
- `POST /api/requests/:id/approve` - Approve request
- `POST /api/requests/:id/reject` - Reject request

### Audit Logs
- `GET /api/audit` - Get audit logs (Admin only, filterable & paginated)
- `GET /api/audit/:id` - Get audit log by ID

## Workflow Explanation

### Request Lifecycle

1. **DRAFT**: Request created, can be edited or deleted
2. **SUBMITTED**: Request submitted, approval flow determined
3. **PENDING_APPROVAL**: Waiting for approver action
4. **APPROVED/REJECTED**: Final states (terminal)
5. **CANCELLED**: Request cancelled (terminal)

### Approval Flow Example

For an Expense request:
- If amount ≤ ₹5000: Manager approval only
- If amount > ₹5000: Manager + Finance approval (sequential)

The system:
1. Evaluates request data against approval flow conditions
2. Determines required approvers
3. Assigns first approver as `currentApprover`
4. On approval, moves to next approver or completes
5. On rejection, immediately rejects the request

## Security Features

- Password hashing with bcrypt
- JWT token expiration and rotation
- Input validation with express-validator
- Rate limiting on API endpoints
- CORS configuration
- Centralized error handling
- SQL injection prevention (MongoDB)
- XSS protection (input sanitization)

## Testing

To test the system:

1. Register a new user (defaults to EMPLOYEE role)
2. Create a request (starts in DRAFT)
3. Submit the request (moves to PENDING_APPROVAL)
4. Login as a Manager/Admin to approve/reject
5. View audit logs as Admin

## Future Enhancements (Optional/Bonus)

- [ ] Docker containerization
- [ ] Redis for caching and background jobs
- [ ] Swagger/OpenAPI documentation
- [ ] Unit tests (Jest)
- [ ] Deployment configuration (Render/Railway/AWS)
- [ ] Email notifications
- [ ] Real-time updates (WebSockets)

## 📖 Additional Documentation

- [Backend README](./backend/README.md) - Detailed backend API documentation
- [Frontend README](./frontend/README.md) - Frontend component and feature documentation
- [Implementation Checklist](./IMPLEMENTATION_CHECKLIST.md) - Complete feature verification

## 🧪 Quick Test Flow

1. **Start Backend**
   ```bash
   cd backend
   npm install
   npm run seed-flows  # Seed approval flows
   npm run create-users  # Create test users
   npm run dev
   ```

2. **Start Frontend**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. **Test Users** (created by `npm run create-users`)
   - Admin: `admin@test.com` / `password123`
   - Manager: `manager@test.com` / `password123`
   - Employee: `employee@test.com` / `password123`

4. **Test Workflow**
   - Login as Employee
   - Create a Leave/Expense/Access request
   - Submit the request
   - Login as Manager
   - View pending requests
   - Approve/Reject request
   - Login as Admin to view audit logs

## 📝 Notes

- All approval flows are configurable via database
- Manager assignment routes requests automatically
- State transitions are strictly validated
- All actions are logged in audit trail
- Soft deletes preserve data integrity

## 🤝 Contributing

This is a technical assignment project. For questions or issues, please refer to the documentation or code comments.

## 📄 License

ISC

## 👤 Author

Built for MERN Stack Senior Level Technical Assignment

---

**Status: ✅ Production Ready - All Requirements Implemented**

