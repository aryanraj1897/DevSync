
import { useEffect, useState } from 'react';

import { getProjects } from '../features/projects/projectService';
import { getMe } from '../features/auth/authService';

import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
} from '../features/team/teamService';

function TeamMembers() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [members, setMembers] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Load projects and current user
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);

        const [projectResponse, userResponse] = await Promise.all([
          getProjects(),
          getMe(),
        ]);

        const projectList =
          projectResponse.projects ||
          projectResponse.data?.projects ||
          [];

        const user =
          userResponse.user ||
          userResponse.data?.user ||
          null;

        setProjects(projectList);
        setCurrentUser(user);

        if (projectList.length > 0) {
          setSelectedProject(projectList[0]._id);
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load team information.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, []);

  // Load members whenever the selected project changes
  useEffect(() => {
    if (!selectedProject) {
      setMembers([]);
      return;
    }

    const loadMembers = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await getTeamMembers(selectedProject);

        setMembers(response.members || []);
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Unable to load team members.'
        );
      } finally {
        setLoading(false);
      }
    };

    loadMembers();
  }, [selectedProject]);

  // Add a member
  const handleAddMember = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setError('Please enter an email address.');
      return;
    }

    try {
      setAdding(true);
      setError('');
      setSuccess('');

      await addTeamMember(selectedProject, email.trim());

      const response = await getTeamMembers(selectedProject);
      setMembers(response.members || []);

      setEmail('');
      setSuccess('Team member added successfully.');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to add team member.'
      );
    } finally {
      setAdding(false);
    }
  };

  // Remove a member
  const handleRemoveMember = async (memberId) => {
    const confirmed = window.confirm(
      'Are you sure you want to remove this team member?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      await removeTeamMember(selectedProject, memberId);

      setMembers((previousMembers) =>
        previousMembers.filter(
          (member) => member._id !== memberId
        )
      );

      setSuccess('Team member removed successfully.');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to remove team member.'
      );
    }
  };

  if (loading && projects.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading team information...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">

      {/* Page Header */}
      <div className="max-w-6xl mx-auto">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">

          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Team Members
            </h1>

            <p className="text-gray-500 mt-2">
              Manage your project team and collaborate together.
            </p>
          </div>

          <div className="bg-white border rounded-xl px-5 py-3">
            <p className="text-sm text-gray-500">
              Total Members
            </p>

            <p className="text-2xl font-bold text-gray-900">
              {members.length}
            </p>
          </div>

        </div>

        {/* Project Selection */}
        <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">

          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Select Project
          </label>

          <select
            value={selectedProject}
            onChange={(e) => {
              setSelectedProject(e.target.value);
              setSuccess('');
              setError('');
            }}
            className="w-full md:w-96 border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Choose a project</option>

            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>

        </div>

        {!selectedProject ? (
          <div className="bg-white rounded-xl border p-10 text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              No project selected
            </h2>

            <p className="text-gray-500 mt-2">
              Create a project or select one to manage its team.
            </p>
          </div>
        ) : (
          <>

            {/* Add Member Form */}
            <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">

              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Add Team Member
              </h2>

              <p className="text-gray-500 text-sm mb-5">
                Enter the registered email address of the person
                you want to add.
              </p>

              <form
                onSubmit={handleAddMember}
                className="flex flex-col md:flex-row gap-3"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter member email address"
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />

                <button
                  type="submit"
                  disabled={adding}
                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold px-6 py-3 rounded-lg transition"
                >
                  {adding ? 'Adding...' : '+ Add Member'}
                </button>
              </form>

            </div>

            {/* Notifications */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-5">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 p-4 rounded-lg mb-5">
                {success}
              </div>
            )}

            {/* Members List */}
            <div className="bg-white rounded-xl shadow-sm border p-6">

              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-900">
                  Project Team
                </h2>

                <span className="text-sm text-gray-500">
                  {members.length} members
                </span>
              </div>

              {loading ? (
                <p className="text-gray-500 text-center py-8">
                  Loading members...
                </p>
              ) : members.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No team members found.
                </p>
              ) : (
                <div className="space-y-4">

                  {members.map((member) => {
                    const isOwner =
                      member._id === currentUser?._id ||
                      member._id === currentUser?.id;

                    return (
                      <div
                        key={member._id}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border border-gray-100 rounded-xl p-4 hover:bg-gray-50 transition"
                      >

                        <div className="flex items-center gap-4">

                          <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                            {member.name?.charAt(0).toUpperCase() || 'U'}
                          </div>

                          <div>
                            <h3 className="font-semibold text-gray-900">
                              {member.name}
                            </h3>

                            <p className="text-sm text-gray-500">
                              {member.email}
                            </p>

                            {isOwner && (
                              <span className="inline-block mt-1 text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                You
                              </span>
                            )}
                          </div>

                        </div>

                        {!isOwner && (
                          <button
                            onClick={() =>
                              handleRemoveMember(member._id)
                            }
                            className="text-red-600 hover:bg-red-50 border border-red-200 px-4 py-2 rounded-lg text-sm font-medium"
                          >
                            Remove
                          </button>
                        )}

                      </div>
                    );
                  })}

                </div>
              )}

            </div>

          </>
        )}

      </div>
    </div>
  );
}

export default TeamMembers;
