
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

    // Temporary email-change verification data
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
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model('User', userSchema);

export default User;
