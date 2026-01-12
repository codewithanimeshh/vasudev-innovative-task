/**
 * Extract user-friendly error message from API error
 */
export const getErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred';

  // Network error
  if (!error.response) {
    return 'Network error. Please check your internet connection.';
  }

  // Server error with message
  if (error.response?.data?.error) {
    return error.response.data.error;
  }

  // Validation errors
  if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
    return error.response.data.errors.map(e => e.msg || e.message).join(', ');
  }

  // HTTP status code based messages
  const status = error.response?.status;
  switch (status) {
    case 400:
      return 'Invalid request. Please check your input.';
    case 401:
      return 'Unauthorized. Please login again.';
    case 403:
      return 'Access denied. You do not have permission.';
    case 404:
      return 'Resource not found.';
    case 409:
      return 'Conflict. This resource already exists.';
    case 429:
      return 'Too many requests. Please try again later.';
    case 500:
      return 'Server error. Please try again later.';
    case 503:
      return 'Service unavailable. Please try again later.';
    default:
      return error.message || 'An unexpected error occurred';
  }
};

/**
 * Check if error is a network error
 */
export const isNetworkError = (error) => {
  return !error.response && (error.message === 'Network Error' || error.code === 'ERR_NETWORK');
};

/**
 * Check if error is authentication related
 */
export const isAuthError = (error) => {
  return error.response?.status === 401 || error.response?.status === 403;
};

