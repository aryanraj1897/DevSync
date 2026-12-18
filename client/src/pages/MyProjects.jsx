
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  getProjects,
  updateProject,
  deleteProject,
} from '../features/projects/projectService';

import CreateProject from '../features/projects/CreateProject';
import EditProject from '../features/projects/EditProject';

function MyProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await getProjects();
        setProjects(response.projects || []);
      } catch (error) {
        setError(
          error.response?.data?.message || 'Unable to load projects.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  const handleProjectCreated = (newProject) => {
    setProjects((previous) => [newProject, ...previous]);
  };

  const handleProjectUpdated = async (projectId, updatedData) => {
    try {
      setActionError('');

      const response = await updateProject(projectId, updatedData);

      setProjects((previous) =>
        previous.map((project) =>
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

      setProjects((previous) =>
        previous.filter((project) => project._id !== projectId)
      );
    } catch (error) {
      setActionError(
        error.response?.data?.message || 'Failed to delete project.'
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 text-white p-6">
        <h1 className="text-2xl font-bold mb-10 text-blue-400">
          DevSync
        </h1>

        <nav className="space-y-3">
          <Link
            to="/dashboard"
            className="block p-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            Dashboard
          </Link>

          <Link
            to="/projects"
            className="block p-3 rounded-lg bg-indigo-600 text-white"
          >
            My Projects
          </Link>

          <Link
            to="/tasks"
            className="block p-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            My Tasks
          </Link>

          <Link
            to="/team"
            className="block p-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            Team Members
          </Link>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8">

        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              My Projects
            </h2>

            <p className="text-slate-500 mt-2">
              Create, manage and track your projects.
            </p>
          </div>

          <button
            onClick={() => setShowCreateForm(true)}
            className="bg-indigo-600 text-white px-5 py-3 rounded-lg hover:bg-indigo-700"
          >
            + Create Project
          </button>
        </header>

        {/* Project Count */}
        <section className="bg-white p-6 rounded-xl shadow-sm mb-6">
          <p className="text-slate-500">Total Projects</p>
          <h3 className="text-3xl font-bold text-slate-900 mt-2">
            {projects.length}
          </h3>
        </section>

        {actionError && (
          <p className="mb-4 bg-red-50 text-red-600 p-3 rounded-lg">
            {actionError}
          </p>
        )}

        {/* Project List */}
        <section className="bg-white p-6 rounded-xl shadow-sm">

          <h3 className="text-xl font-bold text-slate-900 mb-6">
            All Projects
          </h3>

          {loading ? (
            <p className="text-slate-500">Loading projects...</p>
          ) : error ? (
            <p className="text-red-600">{error}</p>
          ) : projects.length === 0 ? (
            <p className="text-slate-500">
              No projects found. Create your first project!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

              {projects.map((project) => (
                <div
                  key={project._id}
                  className="border border-slate-200 p-5 rounded-xl hover:shadow-md transition"
                >
                  <h4 className="text-lg font-bold text-slate-900">
                    {project.name}
                  </h4>

                  <p className="text-slate-500 mt-2 min-h-12">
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

      </main>

      {/* Create Project Modal */}
      {showCreateForm && (
        <CreateProject
          onProjectCreated={handleProjectCreated}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {/* Edit Project Modal */}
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

export default MyProjects;
