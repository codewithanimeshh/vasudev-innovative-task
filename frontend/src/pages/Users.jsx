import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Box,
  Pagination,
  Button,
  Alert,
  IconButton,
  Tooltip,
  CircularProgress,
} from '@mui/material';
import { Edit as EditIcon, PersonAdd as PersonAddIcon, Add as AddIcon } from '@mui/icons-material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errorHandler';

const Users = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, [page]);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/users', {
        params: { page, limit: 10 },
      });
      setUsers(response.data.data.users);
      setTotalPages(response.data.data.pagination.pages);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role) => {
    const colors = {
      ADMIN: 'error',
      MANAGER: 'warning',
      EMPLOYEE: 'info',
    };
    return colors[role] || 'default';
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h4" component="h1">
          Users
        </Typography>
        {user?.role === 'ADMIN' && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/users/new')}
            sx={{ boxShadow: 2 }}
          >
            Create User
          </Button>
        )}
      </Box>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : users.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', mt: 3 }}>
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No users found
          </Typography>
          {user?.role === 'ADMIN' && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/users/new')}
              sx={{ mt: 2 }}
            >
              Create First User
            </Button>
          )}
        </Paper>
      ) : (
        <TableContainer component={Paper} elevation={2} sx={{ mt: 3 }}>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'grey.50' }}>
                <TableCell sx={{ fontWeight: 600 }}>Name</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Email</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Role</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 600 }}>Manager</TableCell>
                {(user?.role === 'ADMIN' || user?.role === 'MANAGER') && (
                  <TableCell sx={{ fontWeight: 600 }} align="right">Actions</TableCell>
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((userItem) => (
                <TableRow 
                  key={userItem._id}
                  hover
                  sx={{ '&:hover': { bgcolor: 'action.hover' } }}
                >
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {userItem.firstName} {userItem.lastName}
                    </Typography>
                  </TableCell>
                  <TableCell>{userItem.email}</TableCell>
                  <TableCell>
                    <Chip
                      label={userItem.role}
                      color={getRoleColor(userItem.role)}
                      size="small"
                      sx={{ fontWeight: 500 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={userItem.status}
                      size="small"
                      variant="outlined"
                      color={
                        userItem.status === 'active'
                          ? 'success'
                          : userItem.status === 'deactivated'
                          ? 'default'
                          : 'error'
                      }
                    />
                  </TableCell>
                  <TableCell>
                    {userItem.managerId ? (
                      <Chip
                        label={`${userItem.managerId.firstName || ''} ${userItem.managerId.lastName || ''}`}
                        size="small"
                        variant="outlined"
                        color="info"
                      />
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No Manager
                      </Typography>
                    )}
                  </TableCell>
                  {(user?.role === 'ADMIN' || (user?.role === 'MANAGER' && userItem.managerId?._id === user._id)) && (
                    <TableCell align="right">
                      <Tooltip title="Edit User">
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/users/${userItem._id}/edit`)}
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
          <Pagination
            count={totalPages}
            page={page}
            onChange={(e, value) => setPage(value)}
          />
        </Box>
      )}
    </Box>
  );
};

export default Users;

