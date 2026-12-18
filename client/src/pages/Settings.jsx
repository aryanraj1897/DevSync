
import { useEffect, useState } from 'react';

import {
  getMe,
  updateProfile,
  requestEmailChangeOTP,
  verifyEmailChangeOTP,
} from '../features/auth/authService';

function Settings() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await getMe();

        setName(response.user.name || '');
        setEmail(response.user.email || '');
      } catch (err) {
        setError(
          err.response?.data?.message || 'Unable to load profile.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // Update profile name
  const handleProfileSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (name.trim().length < 2) {
      setError('Name must contain at least 2 characters.');
      return;
    }

    try {
      setSaving(true);

      const response = await updateProfile({
        name: name.trim(),
      });

      setName(response.user.name);
      setMessage('Profile updated successfully!');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to update profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Request OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (!newEmail.trim()) {
      setError('Please enter your new email address.');
      return;
    }

    try {
      setSendingOtp(true);

      const response = await requestEmailChangeOTP(
        newEmail.trim()
      );

      setOtpSent(true);
      setOtp('');
      setMessage(response.message);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to send OTP.'
      );
    } finally {
      setSendingOtp(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setMessage('');
    setError('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Please enter a valid 6-digit OTP.');
      return;
    }

    try {
      setSaving(true);

      const response = await verifyEmailChangeOTP(otp);

      setEmail(response.user.email);
      setNewEmail('');
      setOtp('');
      setOtpSent(false);

      setMessage('Email address updated successfully!');
    } catch (err) {
      setError(
        err.response?.data?.message || 'OTP verification failed.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading settings...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="max-w-4xl mx-auto">

        <h1 className="text-3xl font-bold text-slate-800">
          Settings
        </h1>

        <p className="text-slate-500 mt-2">
          Manage your account information and preferences.
        </p>

        {message && (
          <div className="bg-green-50 text-green-700 p-3 rounded-lg mt-6 text-sm">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mt-6 text-sm">
            {error}
          </div>
        )}

        {/* PROFILE SETTINGS */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-8 p-6 md:p-8">

          <h2 className="text-xl font-semibold text-slate-800">
            Profile Settings
          </h2>

          <p className="text-sm text-slate-500 mt-1 mb-6">
            Update your personal account information.
          </p>

          <form
            onSubmit={handleProfileSubmit}
            className="space-y-5"
          >
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Full Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={50}
                required
                className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-6 py-3 rounded-lg transition"
            >
              {saving ? 'Saving...' : 'Save Name'}
            </button>
          </form>
        </div>

        {/* EMAIL SETTINGS */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-6 p-6 md:p-8">

          <h2 className="text-xl font-semibold text-slate-800">
            Change Email Address
          </h2>

          <p className="text-sm text-slate-500 mt-1 mb-6">
            Verify your new email address using a 6-digit OTP.
          </p>

          <div className="mb-5">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Current Email
            </label>

            <input
              type="email"
              value={email}
              disabled
              className="w-full border border-slate-200 bg-slate-100 text-slate-500 rounded-lg px-4 py-3"
            />
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOTP} className="space-y-5">

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  New Email Address
                </label>

                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  placeholder="Enter your new email address"
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={sendingOtp}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-6 py-3 rounded-lg transition"
              >
                {sendingOtp ? 'Sending OTP...' : 'Send Verification OTP'}
              </button>

            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-5">

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Verification OTP
                </label>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, ''))
                  }
                  required
                  placeholder="Enter 6-digit OTP"
                  className="w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 tracking-widest"
                />

                <p className="text-xs text-slate-400 mt-2">
                  Check the inbox of {newEmail}. OTP expires in 5 minutes.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">

                <button
                  type="submit"
                  disabled={saving}
                  className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-medium px-6 py-3 rounded-lg transition"
                >
                  {saving ? 'Verifying...' : 'Verify and Update Email'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtp('');
                    setError('');
                    setMessage('');
                  }}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-medium px-6 py-3 rounded-lg transition"
                >
                  Cancel
                </button>

              </div>

            </form>
          )}
        </div>

        {/* SECURITY */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-6 p-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Account Security
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            Your account is protected using JWT authentication and email verification.
          </p>
        </div>

      </div>
    </div>
  );
}

export default Settings;
