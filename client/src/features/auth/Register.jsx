
import { useState } from 'react';
import { register } from './authService';

function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password validation rules
  const passwordRules = [
    {
      label: 'At least 8 characters',
      valid: formData.password.length >= 8,
    },
    {
      label: 'One uppercase letter (A-Z)',
      valid: /[A-Z]/.test(formData.password),
    },
    {
      label: 'One lowercase letter (a-z)',
      valid: /[a-z]/.test(formData.password),
    },
    {
      label: 'One number (0-9)',
      valid: /[0-9]/.test(formData.password),
    },
    {
      label: 'One special character (@, #, $, etc.)',
      valid: /[^A-Za-z0-9\s]/.test(formData.password),
    },
  ];

  const isPasswordStrong = passwordRules.every(
    (rule) => rule.valid
  );

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });

    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isPasswordStrong) {
      setError('Please satisfy all password requirements.');
      return;
    }

    setLoading(true);

    try {
      await register(formData);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-slate-900 p-8 rounded-2xl border border-slate-800">

        <h1 className="text-3xl font-bold text-white text-center mb-2">
          Join DevSync
        </h1>

        <p className="text-slate-400 text-center mb-8">
          Create your account and start collaborating
        </p>

        {error && (
          <p className="text-red-400 text-sm mb-4 text-center">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* FULL NAME */}
          <div>
            <label className="block text-slate-300 mb-2">
              Full Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter your name"
              minLength={2}
              maxLength={50}
              required
              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* EMAIL */}
          <div>
            <label className="block text-slate-300 mb-2">
              Email Address
            </label>

            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* PASSWORD */}
          <div>
            <label className="block text-slate-300 mb-2">
              Password
            </label>

            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Create a strong password"
              minLength={8}
              required
              className="w-full p-3 rounded-lg bg-slate-800 text-white border border-slate-700 focus:outline-none focus:border-blue-500"
            />

            {/* PASSWORD REQUIREMENTS */}
            <div className="mt-4 p-4 rounded-lg bg-slate-800 border border-slate-700">

              <p className="text-sm font-semibold text-slate-300 mb-3">
                Password requirements
              </p>

              <div className="space-y-2">
                {passwordRules.map((rule, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 text-sm"
                  >
                    <span
                      className={
                        rule.valid
                          ? 'text-green-400'
                          : 'text-slate-500'
                      }
                    >
                      {rule.valid ? '✓' : '○'}
                    </span>

                    <span
                      className={
                        rule.valid
                          ? 'text-green-400'
                          : 'text-slate-400'
                      }
                    >
                      {rule.label}
                    </span>
                  </div>
                ))}
              </div>

              {formData.password && (
                <p
                  className={`text-xs mt-3 font-medium ${
                    isPasswordStrong
                      ? 'text-green-400'
                      : 'text-yellow-400'
                  }`}
                >
                  {isPasswordStrong
                    ? 'Strong password!'
                    : 'Your password does not meet all requirements.'}
                </p>
              )}
            </div>
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading || !isPasswordStrong}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-lg transition"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

        </form>

        <p className="text-slate-400 text-center mt-6 text-sm">
          Already have an account?{' '}
          <a
            href="/login"
            className="text-blue-400 hover:underline"
          >
            Sign in
          </a>
        </p>

      </div>
    </div>
  );
}

export default Register;
