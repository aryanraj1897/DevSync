
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  requestPasswordResetOTP,
  verifyPasswordResetOTP,
} from '../features/auth/authService';

const ForgotPassword = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Request OTP
  const handleSendOTP = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await requestPasswordResetOTP(email);

      setMessage(
        response.message ||
        'If an account exists, a password reset OTP has been sent.'
      );

      setStep(2);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to send OTP. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError('');
    setMessage('');

    try {
      const response = await verifyPasswordResetOTP(email, otp);

      if (!response.resetToken) {
        throw new Error('Reset token was not received.');
      }

      navigate('/reset-password', {
        state: { resetToken: response.resetToken },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Invalid OTP. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-xl">

        <h1 className="text-3xl font-bold text-white text-center">
          Forgot Password?
        </h1>

        <p className="mt-3 text-center text-slate-400">
          {step === 1
            ? 'Enter your registered email address to receive an OTP.'
            : 'Enter the 6-digit OTP sent to your email address.'}
        </p>

        {error && (
          <div className="mt-5 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-5 rounded-lg bg-green-500/10 p-3 text-sm text-green-400">
            {message}
          </div>
        )}

        {step === 1 ? (
          <form onSubmit={handleSendOTP} className="mt-6 space-y-5">

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>

          </form>
        ) : (
          <form onSubmit={handleVerifyOTP} className="mt-6 space-y-5">

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Enter OTP
              </label>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, ''))
                }
                placeholder="Enter 6-digit OTP"
                required
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-center tracking-widest text-white outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

          </form>
        )}

        <button
          onClick={() => navigate('/login')}
          className="mt-6 w-full text-center text-sm text-slate-400 hover:text-blue-400"
        >
          Back to Login
        </button>

      </div>
    </div>
  );
};

export default ForgotPassword;
