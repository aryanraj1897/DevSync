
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

// Logout user
export const logout = () => {
  localStorage.removeItem('devsync_token');
};
