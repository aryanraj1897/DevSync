
import API from '../../services/api';

// Register a new user
export const register = async (userData) => {
  const response = await API.post('/auth/register', userData);

  if (response.data.token) {
    localStorage.setItem('devsync_token', response.data.token);
  }

  return response.data;
};

// Login existing user
export const login = async (userData) => {
  const response = await API.post('/auth/login', userData);

  if (response.data.token) {
    localStorage.setItem('devsync_token', response.data.token);
  }

  return response.data;
};

// Get logged-in user
export const getMe = async () => {
  const response = await API.get('/auth/me');
  return response.data;
};

// Update user profile
export const updateProfile = async (profileData) => {
  const response = await API.put('/auth/profile', profileData);
  return response.data;
};

// Request email change OTP
export const requestEmailChangeOTP = async (newEmail) => {
  const response = await API.post('/auth/email/request-otp', {
    newEmail,
  });

  return response.data;
};

// Verify email change OTP
export const verifyEmailChangeOTP = async (otp) => {
  const response = await API.post('/auth/email/verify-otp', {
    otp,
  });

  return response.data;
};

// Request password reset OTP
export const requestPasswordResetOTP = async (email) => {
  const response = await API.post('/auth/password/forgot', {
    email,
  });

  return response.data;
};

// Verify password reset OTP
export const verifyPasswordResetOTP = async (email, otp) => {
  const response = await API.post('/auth/password/verify-otp', {
    email,
    otp,
  });

  return response.data;
};

// Reset password
export const resetPassword = async (resetToken, newPassword) => {
  const response = await API.post('/auth/password/reset', {
    resetToken,
    newPassword,
  });

  return response.data;
};

// Logout user
export const logout = () => {
  localStorage.removeItem('devsync_token');
};
