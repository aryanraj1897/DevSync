
import { useEffect, useState } from 'react';

import { getMe } from '../features/auth/authService';
import { getProjects } from '../features/projects/projectService';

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

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [addingMember, setAddingMember] = useState(false);

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Load projects and current user
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoadingProjects(true);
        setError('');

        const userResponse = await getMe();
        setCurrentUser(userResponse.user || userResponse);

        const projectResponse = await getProjects();

        console.log('Projects API Response:', projectResponse);
        console.log('Projects List:', projectResponse.projects);

        const projectList =
          projectResponse.projects ||
          projectResponse.data?.projects ||
          [];

        setProjects(projectList);

        if (projectList.length > 0) {
          setSelectedProject(projectList[0]._id);
        }
      } catch (err) {
        console.error(
          'Projects API Error:',
          err.response?.data || err
        );

        setError(
          err.response?.data?.message ||
          'Unable to load projects. Please check your login and backend server.'
        );
      } finally {
        setLoadingProjects(false);
      }
    };

    loadInitialData();
  }, []);

  // Load team members whenever project changes
  useEffect(() => {
    if (!selectedProject) {
      setMembers([]);
      return;
    }

    const loadMembers = async () => {
      try {
        setLoadingMembers(true);
        setError('');

        const response = await getTeamMembers(selectedProject);

        console.log('Team Members API Response:', response);

        setMembers(response.members || []);
      } catch (err) {
        console.error(
          'Team Members API Error:',
          err.response?.data || err
        );

        setError(
          err.response?.data?.message ||
          'Unable to load team members.'
        );
      } finally {
        setLoadingMembers(false);
      }
    };

    loadMembers();
  }, [selectedProject]);

  // Add a team member
  const handleAddMember = async (e) => {
    e.preventDefault();

    if (!email.trim()) {
      setError('Please enter an email address.');
      return;
    }

    try {
      setAddingMember(true);
      setError('');
      setMessage('');

      const response = await addTeamMember(
        selectedProject,
        email.trim()
      );

      setMessage(
        response.message || 'Team member added successfully.'
      );

      setEmail('');

      const updatedResponse = await getTeamMembers(selectedProject);
      setMembers(updatedResponse.members || []);
    } catch (err) {
      console.error(
        'Add Team Member Error:',
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        'Unable to add team member.'
      );
    } finally {
      setAddingMember(false);
    }
  };

  // Remove a team member
  const handleRemoveMember = async (memberId) => {
    const confirmed = window.confirm(
      'Are you sure you want to remove this team member?'
    );

    if (!confirmed) return;

    try {
      setError('');
      setMessage('');

      const response = await removeTeamMember(
        selectedProject,
        memberId
      );

      setMessage(
        response.message || 'Team member removed successfully.'
      );

      const updatedResponse = await getTeamMembers(selectedProject);
      setMembers(updatedResponse.members || []);
    } catch (err) {
      console.error(
        'Remove Team Member Error:',
        err.response?.data || err
      );

      setError(
        err.response?.data?.message ||
        'Unable to remove team member.'
      );
    }
  };

  if (loadingProjects) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-lg text-gray-600">
          Loading projects...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Team Members
          </h1>

          <p className="text-gray-500 mt-2">
            Manage your project team and collaborate together.
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {/* Success Message */}
        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {message}
          </div>
        )}

        {/* No Projects */}
        {projects.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              No Projects Found
            </h2>

            <p className="text-gray-500 mt-2">
              Create a project first to manage its team members.
            </p>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">

              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-gray-500 text-sm">
                  Total Members
                </p>

                <h2 className="text-3xl font-bold text-gray-900 mt-2">
                  {members.length}
                </h2>
              </div>

              <div className="bg-white rounded-xl shadow-sm p-6">
                <p className="text-gray-500 text-sm">
                  Total Projects
                </p>

                <h2 className="text-3xl font-bold text-gray-900 mt-2">
                  {projects.length}
                </h2>
              </div>

            </div>

            {/* Project Selection */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Select Project
              </label>

              <select
                value={selectedProject}
                onChange={(e) => {
                  setSelectedProject(e.target.value);
                  setMessage('');
                  setError('');
                }}
                className="w-full md:w-1/2 border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">
                  Choose a project
                </option>

                {projects.map((project) => (
                  <option
                    key={project._id}
                    value={project._id}
                  >
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            {selectedProject && (
              <>
                {/* Add Team Member */}
                <div className="bg-white rounded-xl shadow-sm p-6 mb-8">

                  <h2 className="text-xl font-semibold text-gray-900 mb-4">
                    Add Team Member
                  </h2>

                  <form
                    onSubmit={handleAddMember}
                    className="flex flex-col md:flex-row gap-3"
                  >
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter registered user's email"
                      className="flex-1 border border-gray-300 rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />

                    <button
                      type="submit"
                      disabled={addingMember}
                      className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium px-6 py-3 rounded-lg"
                    >
                      {addingMember ? 'Adding...' : 'Add Member'}
                    </button>
                  </form>

                  <p className="text-sm text-gray-500 mt-3">
                    The user must already have a DevSync account.
                  </p>
                </div>

                {/* Team Members List */}
                <div className="bg-white rounded-xl shadow-sm p-6">

                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">
                      Project Team
                    </h2>

                    <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                      {members.length} Members
                    </span>
                  </div>

                  {loadingMembers ? (
                    <p className="text-gray-500">
                      Loading team members...
                    </p>
                  ) : members.length === 0 ? (
                    <p className="text-gray-500">
                      No team members found.
                    </p>
                  ) : (
                    <div className="space-y-4">

                      {members.map((member) => {
                        const isOwner =
                          projects.find(
                            (project) =>
                              project._id === selectedProject
                          )?.owner?._id === member._id ||
                          projects.find(
                            (project) =>
                              project._id === selectedProject
                          )?.owner === member._id;

                        const isCurrentUser =
                          currentUser?._id === member._id ||
                          currentUser?.id === member._id;

                        return (
                          <div
                            key={member._id}
                            className="flex flex-col md:flex-row md:items-center justify-between gap-4 border border-gray-200 rounded-lg p-4"
                          >
                            <div className="flex items-center gap-4">

                              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-lg">
                                {member.name?.charAt(0).toUpperCase() || 'U'}
                              </div>

                              <div>
                                <h3 className="font-semibold text-gray-900">
                                  {member.name}

                                  {isCurrentUser && (
                                    <span className="text-gray-400 text-sm ml-2">
                                      (You)
                                    </span>
                                  )}
                                </h3>

                                <p className="text-sm text-gray-500">
                                  {member.email}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">

                              {isOwner ? (
                                <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-sm font-medium">
                                  Owner
                                </span>
                              ) : (
                                <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                                  Member
                                </span>
                              )}

                              {!isOwner && (
                                <button
                                  onClick={() =>
                                    handleRemoveMember(member._id)
                                  }
                                  className="text-red-600 hover:bg-red-50 border border-red-200 px-3 py-2 rounded-lg text-sm"
                                >
                                  Remove
                                </button>
                              )}

                            </div>
                          </div>
                        );
                      })}

                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default TeamMembers;
