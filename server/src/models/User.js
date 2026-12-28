
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },

    avatar: {
      type: String,
      default: '',
    },

    // Email change verification data
    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: null,
      select: false,
    },

    emailChangeOtpHash: {
      type: String,
      default: null,
      select: false,
    },

    emailChangeOtpExpires: {
      type: Date,
      default: null,
      select: false,
    },

    emailChangeOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    // Password reset verification data
    passwordResetOtpHash: {
      type: String,
      default: null,
      select: false,
    },

    passwordResetOtpExpires: {
      type: Date,
      default: null,
      select: false,
    },

    passwordResetOtpAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    // Token version for session invalidation
    tokenVersion: {
      type: Number,
      default: 0,
    },

    // ACCOUNT LOCKOUT SECURITY
    failedLoginAttempts: {
      type: Number,
      default: 0,
      select: false,
    },

    lockUntil: {
      type: Date,
      default: null,
      select: false,
    },

    lastFailedLoginAt: {
      type: Date,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model('User', userSchema);

export default User;
