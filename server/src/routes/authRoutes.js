
import express from 'express';

import {
  registerUser,
  loginUser,
  updateProfile,
  requestEmailChangeOTP,
  verifyEmailChangeOTP,
  requestPasswordResetOTP,
  verifyPasswordResetOTP,
  resetPassword,
} from '../controllers/authController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Register
router.post('/register', registerUser);

// Login
router.post('/login', loginUser);

// Forgot password: request OTP
router.post('/password/forgot', requestPasswordResetOTP);

// Verify password reset OTP
router.post('/password/verify-otp', verifyPasswordResetOTP);

// Reset password
router.post('/password/reset', resetPassword);

// Get logged-in user
router.get('/me', protect, (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      avatar: req.user.avatar,
    },
  });
});

// Update profile name
router.put('/profile', protect, updateProfile);

// Request OTP for changing email
router.post('/email/request-otp', protect, requestEmailChangeOTP);

// Verify OTP and update email
router.post('/email/verify-otp', protect, verifyEmailChangeOTP);

export default router;
