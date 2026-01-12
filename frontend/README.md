# Frontend - Workflow Management System

Modern React application built with Material-UI for managing workflow-driven request approvals. Features role-based dashboards, request management, user administration, and comprehensive audit logging.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Backend API running (see backend README)

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Configure environment variables** (optional)
```bash
cp .env.example .env
```

Update `.env` if needed:
```env
VITE_API_URL=http://localhost:5000/api
```

3. **Run the development server**
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

4. **Build for production**
```bash
npm run build
```

5. **Preview production build**
```bash
npm run preview
```

## 📁 Project Structure

```
frontend/
├── src/
│   ├── components/          # Reusable components
│   │   ├── Layout.jsx       # Main layout with navigation
│   │   └── PrivateRoute.jsx # Route protection component
│   ├── pages/               # Page components
│   │   ├── Login.jsx       # Login page
│   │   ├── Register.jsx    # Registration page
│   │   ├── Dashboard.jsx   # Dashboard with stats
│   │   ├── Users.jsx       # Users listing
│   │   ├── CreateUser.jsx  # Create user (Admin)
│   │   ├── EditUser.jsx    # Edit user
│   │   ├── Requests.jsx    # Requests listing
│   │   ├── CreateRequest.jsx # Create request
│   │   ├── RequestDetail.jsx # Request details & actions
│   │   ├── EditRequest.jsx # Edit request (DRAFT only)
│   │   └── AuditLogs.jsx   # Audit logs (Admin only)
│   ├── context/             # React Context
│   │   └── AuthContext.jsx  # Authentication state
│   ├── utils/               # Utility functions
│   │   ├── api.js          # Axios instance with interceptors
│   │   └── errorHandler.js  # Error message extraction
│   ├── App.jsx             # Main app component with routing
│   ├── main.jsx            # React entry point
│   └── index.css           # Global styles
├── index.html              # HTML template
└── vite.config.js          # Vite configuration
```

## 🎨 Features

### Authentication
- User registration with role selection (Employee, Manager, Admin)
- Manager assignment during registration (for Employees)
- Login with email and password
- Automatic token refresh
- Protected routes based on authentication and roles

### Dashboard
- **Employee Dashboard**: Shows own request statistics
- **Manager Dashboard**: Shows pending approvals and team requests
- **Admin Dashboard**: Shows system-wide statistics

### User Management
- **Users List**: View all users (RBAC filtered)
  - Admin: Sees all users
  - Manager: Sees self + assigned employees
  - Employee: Sees only self
- **Create User**: Admin can create users with role and manager assignment
- **Edit User**: Admin/Manager can edit user details and assign managers
- **User Details**: View user information with role badges

### Request Management
- **Create Request**: Employees can create Leave, Expense, or Access requests
- **Request List**: View all requests (RBAC filtered) with filters
  - Filter by state (DRAFT, PENDING_APPROVAL, APPROVED, etc.)
  - Filter by type (Leave, Expense, Access)
  - Pagination support
- **Request Details**: View full request details with approval history
- **Edit Request**: Edit requests in DRAFT state only
- **State Transitions**: Submit, cancel requests
- **Approval Actions**: Managers/Admins can approve/reject requests

### Approval Workflow
- **Pending Approvals**: Managers see requests from assigned employees
- **Approval History**: View complete approval history for each request
- **Dynamic Routing**: Requests automatically route to employee's manager
- **Multi-level Approvals**: Support for sequential approvals (e.g., Manager → Admin)

### Audit Logs (Admin Only)
- View all system audit logs
- Filter by action type
- Pagination support
- Detailed action information

## 🎯 User Roles & Permissions

### Employee
- Create and manage own requests
- View own profile
- Submit requests for approval
- Cancel own requests (before approval)

### Manager
- View assigned employees
- Approve/reject requests from assigned employees
- View team request statistics
- Edit assigned employees' profiles

### Admin
- Full system access
- Create, edit, delete users
- Assign roles and managers
- View all requests
- Approve/reject any request
- Access audit logs
- System-wide statistics

## 🔐 Route Protection

Routes are protected using `PrivateRoute` component:
- **Public Routes**: `/login`, `/register`
- **Authenticated Routes**: All other routes require login
- **Role-Based Routes**: Some routes require specific roles
  - `/users/new` - Admin only
  - `/audit` - Admin only

## 🎨 UI/UX Features

- **Material-UI Design**: Modern, responsive design
- **Theme Customization**: Custom color scheme and typography
- **Loading States**: Loading indicators for async operations
- **Error Handling**: User-friendly error messages
- **Empty States**: Helpful messages when no data available
- **Form Validation**: Client-side validation with helpful messages
- **Responsive Design**: Works on desktop and mobile devices

## 📡 API Integration

The frontend communicates with the backend through:
- **Axios Instance**: Configured in `src/utils/api.js`
- **Request Interceptors**: Automatically adds JWT token to requests
- **Response Interceptors**: Handles token refresh and error responses
- **Error Handling**: Centralized error message extraction

### API Base URL
Default: `http://localhost:5000/api`
Can be configured via `VITE_API_URL` environment variable

## 🛠️ Technologies

- **React 18**: UI library with hooks
- **React Router DOM**: Client-side routing
- **Material-UI (MUI)**: Component library
- **Axios**: HTTP client
- **Vite**: Build tool and dev server

## 📦 Dependencies

### Core
- `react` - UI library
- `react-dom` - React DOM renderer
- `react-router-dom` - Routing
- `@mui/material` - Material-UI components
- `@mui/icons-material` - Material-UI icons
- `axios` - HTTP client

### Development
- `vite` - Build tool
- `@vitejs/plugin-react` - Vite React plugin

## 🔧 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

## 🎯 Key Components

### Layout
- Navigation bar with role-based menu items
- User profile display
- Logout functionality
- Active route highlighting

### PrivateRoute
- Checks authentication status
- Redirects to login if not authenticated
- Enforces role-based access

### AuthContext
- Global authentication state
- Login, register, logout functions
- Token management
- User profile data

## 🐛 Error Handling

- **Network Errors**: User-friendly messages for connection issues
- **Validation Errors**: Field-specific error messages
- **Authorization Errors**: Clear messages for permission issues
- **Server Errors**: Generic error messages with details when available

## 🚀 Build & Deployment

### Development
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

Output will be in `dist/` directory, ready to be served by any static file server.

### Preview Production Build
```bash
npm run preview
```

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🎨 Customization

### Theme
Edit `src/App.jsx` to customize:
- Color scheme
- Typography
- Component styles
- Shape (border radius)

### API Configuration
Update `src/utils/api.js` to modify:
- Base URL
- Request/response interceptors
- Error handling logic

## 📄 License

ISC

---

Built for MERN Stack Senior Level Technical Assignment

