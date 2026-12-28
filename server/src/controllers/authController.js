
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import {
  randomInt,
  createHash,
  timingSafeEqual,
} from 'node:crypto';

import {
  sendEmailOTP,
  sendPasswordResetOTP,
} from '../config/emailService.js';

// CONSTANTS
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_TIME = 15 * 60 * 1000;

// STRONG PASSWORD VALIDATION
const isStrongPassword = (password) => {
  return (
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password)
  );
};

// REGISTER USER
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password',
      });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({
        success: false,
        message:
          'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User already exists',
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    const token = jwt.sign(
      {
        id: user._id,
        tokenVersion: user.tokenVersion,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error during registration',
    });
  }
};

// LOGIN USER WITH ACCOUNT LOCKOUT
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select(
      '+password +failedLoginAttempts +lockUntil +lastFailedLoginAt'
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const now = Date.now();

    // CHECK WHETHER ACCOUNT IS LOCKED
    if (user.lockUntil && user.lockUntil.getTime() > now) {
      const remainingMinutes = Math.ceil(
        (user.lockUntil.getTime() - now) / 60000
      );

      return res.status(423).json({
        success: false,
        message: `Account temporarily locked. Try again after ${remainingMinutes} minute(s).`,
      });
    }

    // RESET AN EXPIRED LOCK
    if (user.lockUntil && user.lockUntil.getTime() <= now) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.lastFailedLoginAt = null;
    }

    // VERIFY PASSWORD
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      user.failedLoginAttempts =
        (user.failedLoginAttempts || 0) + 1;

      user.lastFailedLoginAt = new Date();

      // LOCK ACCOUNT AFTER 5 FAILED ATTEMPTS
      if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_TIME);

        await user.save();

        return res.status(423).json({
          success: false,
          message:
            'Too many failed login attempts. Your account is locked for 15 minutes.',
        });
      }

      await user.save();

      return res.status(401).json({
        success: false,
        message: `Invalid email or password. ${MAX_LOGIN_ATTEMPTS - user.failedLoginAttempts} attempts remaining.`,
      });
    }

    // RESET FAILED ATTEMPTS AFTER SUCCESSFUL LOGIN
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastFailedLoginAt = null;

    await user.save();

    // GENERATE JWT TOKEN
    const token = jwt.sign(
      {
        id: user._id,
        tokenVersion: user.tokenVersion,
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error during login',
    });
  }
};

// UPDATE USER PROFILE
export const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name must contain at least 2 characters.',
      });
    }

    if (name.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Name cannot exceed 50 characters.',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name: name.trim() },
      { returnDocument: 'after', runValidators: true }
    ).select('name email avatar');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
      },
    });
  } catch (error) {
    console.error('Profile update error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while updating profile.',
    });
  }
};

// REQUEST EMAIL CHANGE OTP
export const requestEmailChangeOTP = async (req, res) => {
  try {
    const { newEmail } = req.body;

    if (
      typeof newEmail !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const normalizedEmail = newEmail.trim().toLowerCase();

    if (normalizedEmail === req.user.email) {
      return res.status(400).json({
        success: false,
        message: 'This is already your current email address.',
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already registered.',
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    const otp = randomInt(100000, 1000000).toString();

    const otpHash = createHash('sha256')
      .update(otp)
      .digest('hex');

    user.pendingEmail = normalizedEmail;
    user.emailChangeOtpHash = otpHash;
    user.emailChangeOtpExpires = new Date(
      Date.now() + 5 * 60 * 1000
    );
    user.emailChangeOtpAttempts = 0;

    await user.save();

    try {
      await sendEmailOTP(normalizedEmail, otp);
    } catch (emailError) {
      user.pendingEmail = null;
      user.emailChangeOtpHash = null;
      user.emailChangeOtpExpires = null;
      user.emailChangeOtpAttempts = 0;

      await user.save();
      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: 'Verification OTP sent to your new email address.',
    });
  } catch (error) {
    console.error('Email OTP request error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to send verification OTP.',
    });
  }
};

// VERIFY EMAIL CHANGE OTP
export const verifyEmailChangeOTP = async (req, res) => {
  try {
    const { otp } = req.body;

    if (typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit OTP.',
      });
    }

    const user = await User.findById(req.user._id).select(
      '+pendingEmail +emailChangeOtpHash +emailChangeOtpExpires +emailChangeOtpAttempts'
    );

    if (!user || !user.pendingEmail || !user.emailChangeOtpHash) {
      return res.status(400).json({
        success: false,
        message: 'Please request a new verification OTP.',
      });
    }

    if (user.emailChangeOtpAttempts >= 5) {
      user.pendingEmail = null;
      user.emailChangeOtpHash = null;
      user.emailChangeOtpExpires = null;
      user.emailChangeOtpAttempts = 0;

      await user.save();

      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Request a new OTP.',
      });
    }

    if (
      !user.emailChangeOtpExpires ||
      user.emailChangeOtpExpires.getTime() <= Date.now()
    ) {
      user.pendingEmail = null;
      user.emailChangeOtpHash = null;
      user.emailChangeOtpExpires = null;
      user.emailChangeOtpAttempts = 0;

      await user.save();

      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.',
      });
    }

    const submittedHash = createHash('sha256')
      .update(otp)
      .digest();

    const storedHash = Buffer.from(
      user.emailChangeOtpHash,
      'hex'
    );

    const isValidOTP =
      storedHash.length === submittedHash.length &&
      timingSafeEqual(storedHash, submittedHash);

    if (!isValidOTP) {
      user.emailChangeOtpAttempts += 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${5 - user.emailChangeOtpAttempts} attempts remaining.`,
      });
    }

    const emailAlreadyExists = await User.findOne({
      email: user.pendingEmail,
      _id: { $ne: user._id },
    });

    if (emailAlreadyExists) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already registered.',
      });
    }

    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailChangeOtpHash = null;
    user.emailChangeOtpExpires = null;
    user.emailChangeOtpAttempts = 0;

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Email address updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('OTP verification error:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This email address is already registered.',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error during OTP verification.',
    });
  }
};

// REQUEST PASSWORD RESET OTP
export const requestPasswordResetOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select(
      '+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts'
    );

    const genericMessage =
      'If an account exists with this email, a password reset OTP will be sent.';

    if (!user) {
      return res.status(200).json({
        success: true,
        message: genericMessage,
      });
    }

    const otp = randomInt(100000, 1000000).toString();

    user.passwordResetOtpHash = createHash('sha256')
      .update(otp)
      .digest('hex');

    user.passwordResetOtpExpires = new Date(
      Date.now() + 5 * 60 * 1000
    );

    user.passwordResetOtpAttempts = 0;

    await user.save();

    try {
      await sendPasswordResetOTP(user.email, otp);
    } catch (emailError) {
      user.passwordResetOtpHash = null;
      user.passwordResetOtpExpires = null;
      user.passwordResetOtpAttempts = 0;

      await user.save();
      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: genericMessage,
    });
  } catch (error) {
    console.error('Password reset OTP request error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to process your password reset request.',
    });
  }
};

// VERIFY PASSWORD RESET OTP
export const verifyPasswordResetOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof otp !== 'string' ||
      !/^\d{6}$/.test(otp)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email and 6-digit OTP.',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select(
      '+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts'
    );

    if (!user || !user.passwordResetOtpHash) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired OTP. Please request a new one.',
      });
    }

    if (user.passwordResetOtpAttempts >= 5) {
      user.passwordResetOtpHash = null;
      user.passwordResetOtpExpires = null;
      user.passwordResetOtpAttempts = 0;

      await user.save();

      return res.status(429).json({
        success: false,
        message: 'Too many incorrect attempts. Request a new OTP.',
      });
    }

    if (
      !user.passwordResetOtpExpires ||
      user.passwordResetOtpExpires.getTime() <= Date.now()
    ) {
      user.passwordResetOtpHash = null;
      user.passwordResetOtpExpires = null;
      user.passwordResetOtpAttempts = 0;

      await user.save();

      return res.status(400).json({
        success: false,
        message: 'OTP expired. Please request a new one.',
      });
    }

    const submittedHash = createHash('sha256')
      .update(otp)
      .digest();

    const storedHash = Buffer.from(
      user.passwordResetOtpHash,
      'hex'
    );

    const isValidOTP =
      storedHash.length === submittedHash.length &&
      timingSafeEqual(storedHash, submittedHash);

    if (!isValidOTP) {
      user.passwordResetOtpAttempts += 1;
      await user.save();

      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${5 - user.passwordResetOtpAttempts} attempts remaining.`,
      });
    }

    // CONSUME OTP
    user.passwordResetOtpHash = null;
    user.passwordResetOtpExpires = null;
    user.passwordResetOtpAttempts = 0;

    await user.save();

    // GENERATE RESET TOKEN
    const resetToken = jwt.sign(
      {
        id: user._id,
        purpose: 'password-reset',
        tokenVersion: user.tokenVersion || 0,
      },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully.',
      resetToken,
    });
  } catch (error) {
    console.error('Password reset OTP verification error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to verify password reset OTP.',
    });
  }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (
      typeof resetToken !== 'string' ||
      !resetToken.trim() ||
      !isStrongPassword(newPassword)
    ) {
      return res.status(400).json({
        success: false,
        message:
          'Password must contain at least 8 characters, one uppercase letter, one lowercase letter, one number, and one special character.',
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(resetToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Password reset session is invalid or expired. Start again.',
      });
    }

    if (decoded.purpose !== 'password-reset') {
      return res.status(401).json({
        success: false,
        message: 'Invalid password reset token.',
      });
    }

    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      return res.status(401).json({
        success: false,
        message:
          'This password reset link has already been used. Request a new OTP.',
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    user.password = hashedPassword;
    user.tokenVersion = (user.tokenVersion || 0) + 1;

    // Clear login lockout when password is reset
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastFailedLoginAt = null;

    await user.save();

    return res.status(200).json({
      success: true,
      message:
        'Password reset successfully. Please log in with your new password.',
    });
  } catch (error) {
    console.error('Password reset error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to reset password.',
    });
  }
};
