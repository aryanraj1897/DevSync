
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { getMe, logout } from '../features/auth/authService';
import {
  getProjects,
  updateProject,
  deleteProject,
} from '../features/projects/projectService';
import CreateProject from '../features/projects/CreateProject';
import EditProject from '../features/projects/EditProject';


function Dashboard() {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectError, setProjectError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
const [editingProject, setEditingProject] = useState(null);
const [actionError, setActionError] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await getMe();
        setUser(response.user);
      } catch (error) {
        logout();
        navigate('/login', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate]);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await getProjects();
        setProjects(response.projects);
      } catch (error) {
        setProjectError(
          error.response?.data?.message || 'Unable to load projects.'
        );
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleProjectCreated = (newProject) => {
    setProjects((prevProjects) => [newProject, ...prevProjects]);
  };

const handleProjectUpdated = async (projectId, updatedData) => {
  try {
    setActionError('');

    const response = await updateProject(projectId, updatedData);

    setProjects((prevProjects) =>
      prevProjects.map((project) =>
        project._id === projectId ? response.project : project
      )
    );

    setEditingProject(null);
  } catch (error) {
    setActionError(
      error.response?.data?.message || 'Failed to update project.'
    );
  }
};

const handleProjectDeleted = async (projectId) => {
  const confirmed = window.confirm(
    'Are you sure you want to delete this project?'
  );

  if (!confirmed) return;

  try {
    setActionError('');

    await deleteProject(projectId);

    setProjects((prevProjects) =>
      prevProjects.filter((project) => project._id !== projectId)
    );
  } catch (error) {
    setActionError(
      error.response?.data?.message || 'Failed to delete project.'
    );
  }
};



  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="text-white text-xl">Loading dashboard...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 text-white p-6">
        <h1 className="text-2xl font-bold mb-10 text-blue-400">
          DevSync
        </h1>

        <nav className="space-y-4">
          <p className="bg-indigo-600 p-3 rounded-lg">
            Dashboard
          </p>
          <p className="p-3 text-slate-400">My Projects</p>
          <p className="p-3 text-slate-400">My Tasks</p>
          <p className="p-3 text-slate-400">Team Members</p>
          <p className="p-3 text-slate-400">Settings</p>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">

        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              Welcome, {user.name}!
            </h2>
            <p className="text-slate-500 mt-2">
              Here's your workspace overview.
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="bg-red-600 text-white px-5 py-3 rounded-lg hover:bg-red-700"
          >
            Logout
          </button>
        </header>

        {/* Statistics */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-slate-500">Total Projects</p>
            <h3 className="text-3xl font-bold mt-3 text-slate-900">
              {projects.length}
            </h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-slate-500">Active Tasks</p>
            <h3 className="text-3xl font-bold mt-3 text-slate-900">0</h3>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm">
            <p className="text-slate-500">Completed Tasks</p>
            <h3 className="text-3xl font-bold mt-3 text-slate-900">0</h3>
          </div>

        </section>

        {/* Recent Projects */}
        {actionError && (
  <p className="mb-4 text-red-600 bg-red-50 p-3 rounded-lg">
    {actionError}
  </p>
)}
        <section className="bg-white p-6 rounded-xl shadow-sm">

          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-slate-900">
              Recent Projects
            </h3>

            <button
              onClick={() => setShowCreateForm(true)}
              className="bg-indigo-600 text-white px-5 py-3 rounded-lg hover:bg-indigo-700"
            >
              + Create Project
            </button>
          </div>

          {projectsLoading ? (
            <p className="text-slate-500">Loading projects...</p>
          ) : projectError ? (
            <p className="text-red-600">{projectError}</p>
          ) : projects.length === 0 ? (
            <p className="text-slate-500">
              No projects yet. Create your first project!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              {projects.map((project) => (
                <div
                  key={project._id}
                  className="border border-slate-200 p-5 rounded-xl hover:shadow-md transition"
                >
                  <h4 className="text-lg font-bold text-slate-900">
                    {project.name}
                  </h4>

                  <p className="text-slate-500 mt-2">
                    {project.description || 'No description provided.'}
                  </p>

                
<div className="mt-4 flex justify-between items-center">
  <span className="text-sm text-indigo-600 font-medium">
    {project.status}
  </span>

  <span className="text-xs text-slate-400">
    {new Date(project.createdAt).toLocaleDateString()}
  </span>
</div>

<div className="mt-5 flex gap-3">
  <button
    onClick={() => setEditingProject(project)}
    className="flex-1 bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700"
  >
    Edit
  </button>

  <button
    onClick={() => handleProjectDeleted(project._id)}
    className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
  >
    Delete
  </button>
</div>

                </div>
              ))}

            </div>
          )}

        </section>

        {/* Account Information */}
        <section className="mt-6 bg-white p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-bold text-slate-900">
            Account Information
          </h3>
          <p className="text-slate-500 mt-3">{user.email}</p>
        </section>

      </main>

      {/* Create Project Modal */}
      {showCreateForm && (
        <CreateProject
          onProjectCreated={handleProjectCreated}
          onClose={() => setShowCreateForm(false)}
        />
      )}

{editingProject && (
  <EditProject
    project={editingProject}
    onSave={handleProjectUpdated}
    onClose={() => setEditingProject(null)}
  />
)}


    </div>
  );
}

export default Dashboard;
