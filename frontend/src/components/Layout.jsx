import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  Chip,
  Avatar,
  Menu,
  MenuItem,
  IconButton,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Assignment as RequestsIcon,
  People as UsersIcon,
  History as AuditIcon,
  Logout as LogoutIcon,
  AccountCircle,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const Layout = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'ADMIN':
        return 'error';
      case 'MANAGER':
        return 'warning';
      default:
        return 'info';
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="static" elevation={0} sx={{ bgcolor: 'primary.main' }}>
        <Toolbar sx={{ px: { xs: 2, sm: 3 } }}>
          <Typography variant="h6" component="div" sx={{ flexGrow: 0, mr: 4, fontWeight: 700, letterSpacing: '-0.5px' }}>
            Workflow Management
          </Typography>
          <Box sx={{ flexGrow: 1, display: 'flex', gap: 1 }}>
            <Button
              color="inherit"
              onClick={() => navigate('/')}
              startIcon={<DashboardIcon />}
              sx={{
                mr: 1,
                bgcolor: isActive('/') ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                fontWeight: isActive('/') ? 600 : 400,
              }}
            >
              Dashboard
            </Button>
            <Button
              color="inherit"
              onClick={() => navigate('/requests')}
              startIcon={<RequestsIcon />}
              sx={{
                mr: 1,
                bgcolor: isActive('/requests') ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                fontWeight: isActive('/requests') ? 600 : 400,
              }}
            >
              Requests
            </Button>
            {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
              <Button
                color="inherit"
                onClick={() => navigate('/users')}
                startIcon={<UsersIcon />}
                sx={{
                  mr: 1,
                  bgcolor: isActive('/users') ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                  fontWeight: isActive('/users') ? 600 : 400,
                }}
              >
                Users
              </Button>
            )}
            {user?.role === 'ADMIN' && (
              <Button
                color="inherit"
                onClick={() => navigate('/audit')}
                startIcon={<AuditIcon />}
                sx={{
                  mr: 1,
                  bgcolor: isActive('/audit') ? 'rgba(255, 255, 255, 0.15)' : 'transparent',
                  '&:hover': { bgcolor: 'rgba(255, 255, 255, 0.1)' },
                  fontWeight: isActive('/audit') ? 600 : 400,
                }}
              >
                Audit Logs
              </Button>
            )}
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Chip
              label={user?.role}
              color={getRoleColor(user?.role)}
              size="small"
              sx={{ fontWeight: 600 }}
            />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </Avatar>
              <Typography variant="body2" sx={{ display: { xs: 'none', sm: 'block' } }}>
                {user?.firstName} {user?.lastName}
              </Typography>
            </Box>
            <IconButton color="inherit" onClick={handleLogout} size="small" title="Logout">
              <LogoutIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4, flex: 1 }}>
        {children}
      </Container>
    </Box>
  );
};

export default Layout;


