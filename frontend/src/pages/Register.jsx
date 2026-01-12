import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errorHandler';
import api from '../utils/api';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'EMPLOYEE',
    managerId: '',
  });
  const [managers, setManagers] = useState([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Fetch managers if employee role is selected
    if (formData.role === 'EMPLOYEE') {
      fetchManagers();
    }
  }, [formData.role]);

  const fetchManagers = async () => {
    setLoadingManagers(true);
    try {
      const response = await api.get('/users', { params: { limit: 100 } });
      const allUsers = response.data.data.users || [];
      const managerUsers = allUsers.filter(u => u.role === 'MANAGER' || u.role === 'ADMIN');
      setManagers(managerUsers);
    } catch (err) {
      // Ignore error - managers list is optional
      console.error('Error fetching managers:', err);
    } finally {
      setLoadingManagers(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
      // Reset managerId if role changes from EMPLOYEE
      ...(name === 'role' && value !== 'EMPLOYEE' && { managerId: '' }),
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        ...(formData.role === 'EMPLOYEE' && formData.managerId && { managerId: formData.managerId }),
      };
      await register(payload);
      navigate('/');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper elevation={8} sx={{ p: 5, borderRadius: 3 }}>
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ fontWeight: 700, color: 'primary.main' }}>
              Create Account
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign up to get started with Workflow Management
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="First Name"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Last Name"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              margin="normal"
              required
            />
            <TextField
              fullWidth
              label="Password"
              name="password"
              type="password"
              value={formData.password}
              onChange={handleChange}
              margin="normal"
              required
              helperText="Minimum 6 characters"
            />
            <FormControl fullWidth margin="normal">
              <InputLabel>Role *</InputLabel>
              <Select
                name="role"
                value={formData.role}
                onChange={handleChange}
                label="Role *"
                required
              >
                <MenuItem value="EMPLOYEE">Employee</MenuItem>
                <MenuItem value="MANAGER">Manager</MenuItem>
                <MenuItem value="ADMIN">Admin</MenuItem>
              </Select>
            </FormControl>
            {formData.role === 'EMPLOYEE' && (
              <FormControl fullWidth margin="normal">
                <InputLabel>Manager (Optional)</InputLabel>
                <Select
                  name="managerId"
                  value={formData.managerId}
                  onChange={handleChange}
                  label="Manager (Optional)"
                  disabled={loadingManagers}
                >
                  <MenuItem value="">
                    <em>No Manager</em>
                  </MenuItem>
                  {managers.map((manager) => (
                    <MenuItem key={manager._id || manager.id} value={manager._id || manager.id}>
                      {manager.firstName} {manager.lastName} ({manager.role})
                    </MenuItem>
                  ))}
                </Select>
                {loadingManagers && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                    Loading managers...
                  </Typography>
                )}
                {!loadingManagers && managers.length === 0 && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                    No managers available. You can assign a manager later.
                  </Typography>
                )}
              </FormControl>
            )}
            {formData.role === 'MANAGER' && (
              <Alert severity="info" sx={{ mt: 2 }}>
                As a Manager, you will be able to approve requests from employees assigned to you.
              </Alert>
            )}
            {formData.role === 'ADMIN' && (
              <Alert severity="info" sx={{ mt: 2 }}>
                As an Admin, you have full system access including user management and audit logs.
              </Alert>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              sx={{ mt: 3, mb: 2, py: 1.5 }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  Registering...
                </>
              ) : (
                'Create Account'
              )}
            </Button>
            <Typography align="center" variant="body2" sx={{ mt: 2 }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
                Sign in
              </Link>
            </Typography>
            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                Note: For testing, you can register as Manager or Admin directly.
              </Typography>
            </Box>
          </form>
        </Paper>
      </Container>
    </Box>
  );
};

export default Register;


