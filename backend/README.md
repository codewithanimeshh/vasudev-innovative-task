# Backend API - Workflow Management System

RESTful API built with Node.js, Express.js, and MongoDB for managing workflow-driven request approvals with dynamic approval flows, role-based access control, and comprehensive audit logging.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local installation or MongoDB Atlas account)
- npm or yarn

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Configure environment variables**
```bash
cp .env.example .env
```

Update `.env` with your configuration:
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

3. **Start MongoDB** (if running locally)
```bash
mongod
```

4. **Seed initial data** (optional)
```bash
# Seed approval flow configurations
npm run seed-flows

# Create test users (Admin, Manager, Employee)
npm run create-users
```

5. **Run the server**
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

The API will be available at `http://localhost:5000`

## 📁 Project Structure

```
backend/
├── models/              # Mongoose schemas
│   ├── User.js          # User model with roles and manager assignment
│   ├── Request.js        # Request model with state machine
│   ├── ApprovalFlow.js   # Configurable approval flow rules
│   ├── ApprovalAction.js # Individual approval/rejection records
│   ├── AuditLog.js       # System audit trail
│   └── RefreshToken.js   # JWT refresh token storage
├── routes/               # Express route handlers
│   ├── auth.js          # Authentication endpoints
│   ├── users.js         # User CRUD operations
│   ├── requests.js      # Request management & approvals
│   └── audit.js         # Audit log access
├── middleware/          # Express middleware
│   ├── auth.js          # JWT authentication & authorization
│   ├── errorHandler.js  # Centralized error handling
│   └── validation.js    # Request validation
├── services/            # Business logic
│   ├── approvalFlowService.js    # Dynamic approval flow engine
│   └── stateTransitionService.js # State transition validation
├── utils/               # Utility functions
│   ├── generateToken.js  # JWT token generation & refresh
│   └── auditLogger.js    # Audit log creation
├── scripts/              # Utility scripts
│   ├── seedApprovalFlows.js  # Seed approval flow rules
│   └── createTestUsers.js    # Create test users
└── server.js            # Express app entry point
```

## 🔐 Authentication & Authorization

### JWT Token System
- **Access Token**: Short-lived (15 minutes), used for API requests
- **Refresh Token**: Long-lived (7 days), stored in database
- **Token Rotation**: Each refresh generates new tokens and revokes old refresh token
- **Immediate Blocking**: User status checked on every protected route

### User Roles
- **ADMIN**: Full system access, can manage all users and view audit logs
- **MANAGER**: Can approve requests from assigned employees, view assigned team members
- **EMPLOYEE**: Can create and manage own requests, view own profile

## 📡 API Endpoints

### Authentication
```
POST   /api/auth/register     Register new user
POST   /api/auth/login        Login user
POST   /api/auth/refresh      Refresh access token
POST   /api/auth/logout       Logout (revoke refresh token)
GET    /api/auth/me           Get current user profile
```

### Users
```
GET    /api/users             Get all users (RBAC filtered)
GET    /api/users/:id         Get user by ID
POST   /api/users             Create user (Admin only)
PUT    /api/users/:id         Update user
DELETE /api/users/:id         Soft delete user (Admin only)
PATCH  /api/users/:id/role    Assign role (Admin only)
```

**RBAC Rules:**
- Admin: Sees all users
- Manager: Sees self + assigned employees
- Employee: Sees only self

### Requests
```
GET    /api/requests                    Get all requests (RBAC filtered)
GET    /api/requests/:id                Get request by ID
POST   /api/requests                    Create request (starts in DRAFT)
PUT    /api/requests/:id                Update request (DRAFT only)
DELETE /api/requests/:id                Soft delete (before SUBMITTED)
POST   /api/requests/:id/transition     State transition with validation
POST   /api/requests/:id/approve        Approve request
POST   /api/requests/:id/reject         Reject request
```

**Request States:**
- `DRAFT` → Editable, can be deleted
- `SUBMITTED` → Approval flow determined
- `PENDING_APPROVAL` → Waiting for approver
- `APPROVED` → Final approved state
- `REJECTED` → Final rejected state
- `CANCELLED` → Cancelled by creator

**RBAC Rules:**
- Employee: Sees only own requests
- Manager: Sees requests from assigned employees + pending approvals
- Admin: Sees all requests

### Audit Logs
```
GET    /api/audit            Get audit logs (Admin only, filterable & paginated)
GET    /api/audit/:id        Get audit log by ID
```

## 🔄 Dynamic Approval Flow Engine

The approval flow system is **configurable** and **not hardcoded**. Approval rules are stored in the database and evaluated dynamically.

### Example Rules (from seed data)
- **Expense > ₹5000**: Manager → Admin (Finance) approval
- **Expense ≤ ₹5000**: Manager approval only
- **Leave**: Manager approval
- **Access**: Manager → Admin approval

### How It Works
1. When a request is submitted, the system evaluates request data (type, amount, etc.)
2. Matches against approval flow conditions
3. Determines required approvers in order
4. Assigns first approver as `currentApprover`
5. On approval, moves to next approver or completes
6. On rejection, immediately rejects the request

### Manager Assignment
- Employees have a `managerId` field
- When determining approvers, system first checks employee's assigned manager
- Requests automatically route to the employee's manager

## 🛡️ Security Features

- **Password Hashing**: bcrypt with salt rounds
- **JWT Expiration**: Short-lived access tokens
- **Refresh Token Rotation**: Prevents token reuse
- **Input Validation**: express-validator on all endpoints
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS**: Configured for frontend origin
- **SQL Injection Prevention**: MongoDB parameterized queries
- **XSS Protection**: Input sanitization
- **Centralized Error Handling**: Consistent error responses
- **Immediate User Blocking**: Status checked on every request

## 📊 State Transition Validation

The system enforces strict state transitions:
- Validates current state
- Validates requested transition
- Validates user role & permissions
- Rejects invalid transitions
- Uses MongoDB transactions for atomic state changes

## 📝 Audit Logging

Every significant action is logged:
- **Who**: User ID and email
- **What**: Action type (CREATE, UPDATE, APPROVE, etc.)
- **Previous State → New State**: For state changes
- **Timestamp**: When the action occurred
- **Metadata**: IP address, user agent, additional context

Only Admin can access audit logs.

## 🧪 Testing

### Test Users
Run the script to create test users:
```bash
npm run create-users
```

This creates:
- Admin: `admin@test.com` / `password123`
- Manager: `manager@test.com` / `password123`
- Employee: `employee@test.com` / `password123`

### Manual Testing Flow
1. Register/Login as Employee
2. Create a request (DRAFT state)
3. Submit request (moves to PENDING_APPROVAL)
4. Login as Manager
5. View pending requests
6. Approve/Reject request
7. Login as Admin to view audit logs

## 🐛 Error Handling

All errors are handled centrally through `errorHandler.js`:
- Validation errors: 400 Bad Request
- Authentication errors: 401 Unauthorized
- Authorization errors: 403 Forbidden
- Not found errors: 404 Not Found
- Server errors: 500 Internal Server Error

## 📦 Dependencies

### Core
- `express` - Web framework
- `mongoose` - MongoDB ODM
- `jsonwebtoken` - JWT token handling
- `bcryptjs` - Password hashing
- `express-validator` - Input validation
- `cors` - CORS middleware
- `express-rate-limit` - Rate limiting
- `dotenv` - Environment variables

### Development
- `nodemon` - Auto-reload in development

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_REFRESH_SECRET` | Refresh token secret | Required |
| `JWT_EXPIRE` | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRE` | Refresh token expiry | `7d` |
| `FRONTEND_URL` | Frontend origin for CORS | `http://localhost:3000` |

## 📚 Additional Notes

- **Soft Deletes**: Users and requests are soft-deleted (marked with `deletedAt` timestamp)
- **Pagination**: All list endpoints support pagination
- **Filtering**: Requests can be filtered by state and type
- **Transactions**: Critical operations use MongoDB transactions
- **Indexes**: Database indexes on frequently queried fields

## 🚀 Deployment

For production deployment:
1. Set `NODE_ENV=production`
2. Use strong, unique secrets for JWT
3. Configure MongoDB Atlas or production MongoDB
4. Set proper CORS origins
5. Use environment-specific rate limiting
6. Enable HTTPS

## 📄 License

ISC

---

Built for MERN Stack Senior Level Technical Assignment

