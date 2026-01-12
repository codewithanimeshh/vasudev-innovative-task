import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Typography,
  Paper,
  Box,
  Button,
  Chip,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errorHandler';

const RequestDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [approveDialog, setApproveDialog] = useState(false);
  const [rejectDialog, setRejectDialog] = useState(false);
  const [cancelDialog, setCancelDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [comment, setComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const fetchRequest = async () => {
    try {
      const response = await api.get(`/requests/${id}`);
      setRequest(response.data.data.request);
    } catch (err) {
      setError('Failed to fetch request');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/requests/${id}/transition`, {
        newState: 'SUBMITTED',
      });
      await fetchRequest();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/requests/${id}/transition`, {
        newState: 'CANCELLED',
      });
      setCancelDialog(false);
      await fetchRequest();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to cancel request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.delete(`/requests/${id}`);
      setDeleteDialog(false);
      navigate('/requests');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete request');
      setActionLoading(false);
    }
  };

  const handleApprove = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/requests/${id}/approve`, { comment });
      setApproveDialog(false);
      setComment('');
      await fetchRequest();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve request');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    setActionLoading(true);
    setError('');
    try {
      await api.post(`/requests/${id}/reject`, { comment });
      setRejectDialog(false);
      setComment('');
      await fetchRequest();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject request');
    } finally {
      setActionLoading(false);
    }
  };

  const getStateColor = (state) => {
    const colors = {
      DRAFT: 'default',
      SUBMITTED: 'info',
      PENDING_APPROVAL: 'warning',
      APPROVED: 'success',
      REJECTED: 'error',
      CANCELLED: 'default',
    };
    return colors[state] || 'default';
  };

  if (loading) return <Typography>Loading...</Typography>;
  if (!request) return <Typography>Request not found</Typography>;

  const canApprove = request.state === 'PENDING_APPROVAL' &&
    request.currentApprover?._id === user?.id;
  const canSubmit = request.state === 'DRAFT' &&
    request.createdBy?._id === user?.id;
  const canCancel = (request.state === 'DRAFT' || request.state === 'SUBMITTED' || request.state === 'PENDING_APPROVAL') &&
    request.createdBy?._id === user?.id;
  const canEdit = request.state === 'DRAFT' &&
    request.createdBy?._id === user?.id;
  const canDelete = (request.state === 'DRAFT' || request.state === 'SUBMITTED') &&
    request.createdBy?._id === user?.id;

  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Request Details
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      <Paper elevation={3} sx={{ p: 4, mt: 3 }}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6">{request.title}</Typography>
          <Chip
            label={request.state}
            color={getStateColor(request.state)}
            sx={{ mt: 1 }}
          />
        </Box>
        <Typography variant="body1" gutterBottom>
          <strong>Type:</strong> {request.type}
        </Typography>
        <Typography variant="body1" gutterBottom>
          <strong>Description:</strong> {request.description}
        </Typography>
        {request.amount > 0 && (
          <Typography variant="body1" gutterBottom>
            <strong>Amount:</strong> ₹{request.amount}
          </Typography>
        )}
        {request.startDate && (
          <Typography variant="body1" gutterBottom>
            <strong>Start Date:</strong> {new Date(request.startDate).toLocaleDateString()}
          </Typography>
        )}
        {request.endDate && (
          <Typography variant="body1" gutterBottom>
            <strong>End Date:</strong> {new Date(request.endDate).toLocaleDateString()}
          </Typography>
        )}
        <Typography variant="body1" gutterBottom>
          <strong>Created By:</strong> {request.createdBy?.firstName}{' '}
          {request.createdBy?.lastName}
        </Typography>
        <Typography variant="body1" gutterBottom>
          <strong>Created At:</strong> {new Date(request.createdAt).toLocaleString()}
        </Typography>
        {request.currentApprover && (
          <Typography variant="body1" gutterBottom>
            <strong>Current Approver:</strong>{' '}
            {request.currentApprover?.firstName}{' '}
            {request.currentApprover?.lastName}
          </Typography>
        )}
        <Box sx={{ mt: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          {canSubmit && (
            <Button 
              variant="contained" 
              onClick={handleSubmit}
              disabled={actionLoading}
            >
              Submit Request
            </Button>
          )}
          {canEdit && (
            <Button
              variant="outlined"
              onClick={() => navigate(`/requests/${id}/edit`)}
            >
              Edit Request
            </Button>
          )}
          {canCancel && (
            <Button
              variant="outlined"
              color="warning"
              onClick={() => setCancelDialog(true)}
              disabled={actionLoading}
            >
              Cancel Request
            </Button>
          )}
          {canDelete && (
            <Button
              variant="outlined"
              color="error"
              onClick={() => setDeleteDialog(true)}
              disabled={actionLoading}
            >
              Delete Request
            </Button>
          )}
          {canApprove && (
            <>
              <Button
                variant="contained"
                color="success"
                onClick={() => setApproveDialog(true)}
                disabled={actionLoading}
              >
                Approve
              </Button>
              <Button
                variant="contained"
                color="error"
                onClick={() => setRejectDialog(true)}
                disabled={actionLoading}
              >
                Reject
              </Button>
            </>
          )}
          <Button variant="outlined" onClick={() => navigate('/requests')}>
            Back
          </Button>
        </Box>
        {request.approvalHistory && request.approvalHistory.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" gutterBottom>
              Approval History
            </Typography>
            {request.approvalHistory.map((history, index) => (
              <Paper key={index} sx={{ p: 2, mt: 1 }}>
                <Typography>
                  <strong>{history.approver?.firstName}{' '}
                  {history.approver?.lastName}</strong> - {history.action}
                </Typography>
                {history.comment && (
                  <Typography variant="body2" color="text.secondary">
                    {history.comment}
                  </Typography>
                )}
                <Typography variant="caption" color="text.secondary">
                  {new Date(history.timestamp).toLocaleString()}
                </Typography>
              </Paper>
            ))}
          </Box>
        )}
      </Paper>

      <Dialog open={approveDialog} onClose={() => setApproveDialog(false)}>
        <DialogTitle>Approve Request</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Comment (optional)"
            multiline
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveDialog(false)} disabled={actionLoading}>Cancel</Button>
          <Button 
            onClick={handleApprove} 
            variant="contained" 
            color="success"
            disabled={actionLoading}
          >
            {actionLoading ? 'Approving...' : 'Approve'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={rejectDialog} onClose={() => setRejectDialog(false)}>
        <DialogTitle>Reject Request</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Rejection Comment"
            multiline
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialog(false)} disabled={actionLoading}>Cancel</Button>
          <Button
            onClick={handleReject}
            variant="contained"
            color="error"
            disabled={!comment || actionLoading}
          >
            {actionLoading ? 'Rejecting...' : 'Reject'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={cancelDialog} onClose={() => setCancelDialog(false)}>
        <DialogTitle>Cancel Request</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to cancel this request? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCancelDialog(false)} disabled={actionLoading}>No</Button>
          <Button
            onClick={handleCancel}
            variant="contained"
            color="warning"
            disabled={actionLoading}
          >
            {actionLoading ? 'Cancelling...' : 'Yes, Cancel'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)}>
        <DialogTitle>Delete Request</DialogTitle>
        <DialogContent>
          <Typography>Are you sure you want to delete this request? This action cannot be undone.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)} disabled={actionLoading}>No</Button>
          <Button
            onClick={handleDelete}
            variant="contained"
            color="error"
            disabled={actionLoading}
          >
            {actionLoading ? 'Deleting...' : 'Yes, Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RequestDetail;

