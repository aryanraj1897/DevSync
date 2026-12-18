
import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  randomInt,
  createHash,
  timingSafeEqual,
} from 'node:crypto';

import { sendEmailOTP } from '../config/emailService.js';

// REGISTER USER
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide name, email and password',
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters',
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
      { id: user._id },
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

// LOGIN USER
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email and password',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = jwt.sign(
      { id: user._id },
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
      { new: true, runValidators: true }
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
    user.emailChangeOtpExpires = new Date(Date.now() + 5 * 60 * 1000);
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
