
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
import { loginLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// ==============================
// AUTHENTICATION ROUTES
// ==============================

// Register a new user
router.post('/register', registerUser);

// Login user with rate limiting
router.post('/login', loginLimiter, loginUser);

// ==============================
// FORGOT PASSWORD ROUTES
// ==============================

// Request password reset OTP
router.post('/password/forgot', requestPasswordResetOTP);

// Verify password reset OTP
router.post('/password/verify-otp', verifyPasswordResetOTP);

// Reset password using reset token
router.post('/password/reset', resetPassword);

// ==============================
// USER PROFILE ROUTES
// ==============================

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

// Update user profile
router.put('/profile', protect, updateProfile);

// ==============================
// EMAIL CHANGE OTP ROUTES
// ==============================

// Request OTP for changing email
router.post('/email/request-otp', protect, requestEmailChangeOTP);

// Verify OTP and update email
router.post('/email/verify-otp', protect, verifyEmailChangeOTP);

export default router;
