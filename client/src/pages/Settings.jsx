
import { useEffect, useState } from 'react';
import { getMe, updateProfile } from '../features/auth/authService';

function Settings() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const handleSubmit = async (e) => {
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

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-8 p-6 md:p-8">
          <h2 className="text-xl font-semibold text-slate-800">
            Profile Settings
          </h2>

          <p className="text-sm text-slate-500 mt-1 mb-6">
            Update your personal account information.
          </p>

          {message && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-5 text-sm">
              {message}
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-5 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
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
                placeholder="Enter your full name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Email Address
              </label>

              <input
                type="email"
                value={email}
                disabled
                className="w-full border border-slate-200 bg-slate-100 text-slate-500 rounded-lg px-4 py-3 cursor-not-allowed"
              />

              <p className="text-xs text-slate-400 mt-2">
                Email address cannot currently be changed.
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-6 py-3 rounded-lg transition"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 mt-6 p-6">
          <h2 className="text-lg font-semibold text-slate-800">
            Account Security
          </h2>

          <p className="text-sm text-slate-500 mt-2">
            Your account is protected using JWT authentication.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Settings;
