
import { useEffect, useState } from 'react';

import { getProjects } from '../features/projects/projectService';

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../features/tasks/taskService';

import { connectSocket } from '../services/socket';

function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [liveMessage, setLiveMessage] = useState('');

  // Create task states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'todo',
    dueDate: '',
  });

  // Edit task states
  const [editingTask, setEditingTask] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete task state
  const [deletingTask, setDeletingTask] = useState('');

  // Helper: add or update a task without duplicates
  const upsertTask = (newTask) => {
    setTasks((previousTasks) => {
      const exists = previousTasks.some(
        (task) => task._id === newTask._id
      );

      if (exists) {
        return previousTasks.map((task) =>
          task._id === newTask._id
            ? { ...task, ...newTask }
            : task
        );
      }

      return [newTask, ...previousTasks];
    });
  };

  // Fetch projects and tasks
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setLoading(true);
        setError('');

        const projectResponse = await getProjects();
        const projectList = projectResponse.projects || [];

        setProjects(projectList);

        const taskResponses = await Promise.all(
          projectList.map((project) => getTasks(project._id))
        );

        const allTasks = taskResponses.flatMap(
          (response, index) =>
            (response.tasks || []).map((task) => ({
              ...task,
              projectName: projectList[index].name,
              projectId: projectList[index]._id,
            }))
        );

        setTasks(allTasks);
      } catch (err) {
        console.error('Fetch tasks error:', err);

        setError(
          err.response?.data?.message || 'Failed to load tasks.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, []);

  // Socket.IO: join project rooms and receive real-time task events
  useEffect(() => {
    if (projects.length === 0) return;

    const socket = connectSocket();

    if (!socket) return;

    const joinProjectRooms = () => {
      projects.forEach((project) => {
        socket.emit('joinProject', project._id);
      });
    };

    const handleTaskCreated = (data) => {
      if (!data?.task) return;

      const project = projects.find(
        (item) => item._id === data.projectId
      );

      if (!project) return;

      upsertTask({
        ...data.task,
        projectName: project.name,
        projectId: project._id,
      });

      setLiveMessage(data.message || 'A new task was created.');
    };

    const handleTaskUpdated = (data) => {
      if (!data?.task) return;

      const project = projects.find(
        (item) => item._id === data.projectId
      );

      if (!project) return;

      upsertTask({
        ...data.task,
        projectName: project.name,
        projectId: project._id,
      });

      setLiveMessage(data.message || 'A task was updated.');
    };

    const handleTaskDeleted = (data) => {
      if (!data?.taskId) return;

      setTasks((previousTasks) =>
        previousTasks.filter(
          (task) => task._id !== data.taskId
        )
      );

      setLiveMessage(data.message || 'A task was deleted.');
    };

    socket.on('connect', joinProjectRooms);
    socket.on('taskCreated', handleTaskCreated);
    socket.on('taskUpdated', handleTaskUpdated);
    socket.on('taskDeleted', handleTaskDeleted);

    // Join immediately if already connected
    if (socket.connected) {
      joinProjectRooms();
    }

    return () => {
      socket.off('connect', joinProjectRooms);
      socket.off('taskCreated', handleTaskCreated);
      socket.off('taskUpdated', handleTaskUpdated);
      socket.off('taskDeleted', handleTaskDeleted);
    };
  }, [projects]);

  // Create task
  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (!selectedProject) {
      setCreateError('Please select a project.');
      return;
    }

    try {
      setCreating(true);
      setCreateError('');

      const taskData = {
        ...formData,
        dueDate: formData.dueDate || null,
      };

      const response = await createTask(
        selectedProject,
        taskData
      );

      const createdTask = response.task || response.data?.task;

      if (!createdTask) {
        throw new Error('Task was created, but no task data was returned.');
      }

      const project = projects.find(
        (item) => item._id === selectedProject
      );

      upsertTask({
        ...createdTask,
        projectName: project?.name || 'Unknown Project',
        projectId: selectedProject,
      });

      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        dueDate: '',
      });

      setSelectedProject('');
      setShowCreateForm(false);
    } catch (err) {
      setCreateError(
        err.response?.data?.message ||
        err.message ||
        'Failed to create task.'
      );
    } finally {
      setCreating(false);
    }
  };

  // Start editing
  const handleEditClick = (task) => {
    setEditingTask({
      ...task,
      title: task.title || '',
      description: task.description || '',
      priority: task.priority || 'medium',
      status: task.status || 'todo',
      dueDate: task.dueDate
        ? new Date(task.dueDate).toISOString().split('T')[0]
        : '',
    });

    setEditError('');
    setShowCreateForm(false);
  };

  // Update task
  const handleUpdateTask = async (e) => {
    e.preventDefault();

    if (!editingTask) return;

    try {
      setUpdating(true);
      setEditError('');

      const {
        title,
        description,
        priority,
        status,
        dueDate,
      } = editingTask;

      const response = await updateTask(
        editingTask.projectId,
        editingTask._id,
        {
          title,
          description,
          priority,
          status,
          dueDate: dueDate || null,
        }
      );

      const updatedTask = response.task || response.data?.task;

      upsertTask({
        ...editingTask,
        ...(updatedTask || {}),
        title,
        description,
        priority,
        status,
        dueDate: dueDate || null,
      });

      setEditingTask(null);
    } catch (err) {
      setEditError(
        err.response?.data?.message ||
        err.message ||
        'Failed to update task.'
      );
    } finally {
      setUpdating(false);
    }
  };

  // Delete task
  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingTask(task._id);
      setError('');

      await deleteTask(task.projectId, task._id);

      setTasks((previousTasks) =>
        previousTasks.filter(
          (item) => item._id !== task._id
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete task.'
      );
    } finally {
      setDeletingTask('');
    }
  };

  // Filter tasks
  const filteredTasks =
    filter === 'all'
      ? tasks
      : tasks.filter((task) => task.status === filter);

  // Task status styles
  const statusStyle = {
    todo: 'bg-gray-100 text-gray-700',
    'in-progress': 'bg-blue-100 text-blue-700',
    completed: 'bg-green-100 text-green-700',
  };

  // Task priority styles
  const priorityStyle = {
    low: 'text-green-600',
    medium: 'text-yellow-600',
    high: 'text-red-600',
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading tasks...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">

        {/* Page heading */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">
              My Tasks
            </h1>

            <p className="text-slate-500 mt-2">
              Manage and track your project tasks.
            </p>
          </div>

          <button
            onClick={() => {
              setShowCreateForm(!showCreateForm);
              setEditingTask(null);
              setCreateError('');
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-medium"
          >
            + Create Task
          </button>
        </div>

        {/* Live notification */}
        {liveMessage && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-3 text-blue-700 text-sm">
            <div className="flex justify-between items-center gap-3">
              <span>{liveMessage}</span>

              <button
                onClick={() => setLiveMessage('')}
                className="font-semibold"
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="mb-5 text-red-600">{error}</p>
        )}

        {/* Create Task Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateTask}
            className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-8"
          >
            <h2 className="text-xl font-semibold mb-5">
              Create New Task
            </h2>

            {createError && (
              <p className="text-red-600 mb-4">{createError}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium mb-2">
                  Task Title
                </label>

                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      title: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                  placeholder="Enter task title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Project
                </label>

                <select
                  required
                  value={selectedProject}
                  onChange={(e) =>
                    setSelectedProject(e.target.value)
                  }
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="">Select Project</option>

                  {projects.map((project) => (
                    <option key={project._id} value={project._id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Priority
                </label>

                <select
                  value={formData.priority}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      priority: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Status
                </label>

                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Due Date
                </label>

                <input
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      dueDate: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>

                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                  placeholder="Describe the task"
                  rows={2}
                />
              </div>

            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                disabled={creating}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg"
              >
                {creating ? 'Creating...' : 'Create Task'}
              </button>

              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="bg-slate-200 hover:bg-slate-300 px-5 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Edit Task Form */}
        {editingTask && (
          <form
            onSubmit={handleUpdateTask}
            className="bg-white rounded-xl shadow-sm border border-blue-200 p-6 mb-8"
          >
            <h2 className="text-xl font-semibold mb-5">
              Edit Task
            </h2>

            {editError && (
              <p className="text-red-600 mb-4">{editError}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium mb-2">
                  Task Title
                </label>

                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={editingTask.title}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      title: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description
                </label>

                <textarea
                  value={editingTask.description}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      description: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                  rows={2}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Priority
                </label>

                <select
                  value={editingTask.priority}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      priority: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Status
                </label>

                <select
                  value={editingTask.status}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      status: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Due Date
                </label>

                <input
                  type="date"
                  value={editingTask.dueDate}
                  onChange={(e) =>
                    setEditingTask({
                      ...editingTask,
                      dueDate: e.target.value,
                    })
                  }
                  className="w-full border rounded-lg px-4 py-2"
                />
              </div>

            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                disabled={updating}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg"
              >
                {updating ? 'Saving...' : 'Save Changes'}
              </button>

              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="bg-slate-200 hover:bg-slate-300 px-5 py-2 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-slate-500">Total Tasks</p>
            <h2 className="text-3xl font-bold mt-2">
              {tasks.length}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-slate-500">In Progress</p>
            <h2 className="text-3xl font-bold text-blue-600 mt-2">
              {tasks.filter(
                (task) => task.status === 'in-progress'
              ).length}
            </h2>
          </div>

          <div className="bg-white p-5 rounded-xl shadow-sm">
            <p className="text-slate-500">Completed</p>
            <h2 className="text-3xl font-bold text-green-600 mt-2">
              {tasks.filter(
                (task) => task.status === 'completed'
              ).length}
            </h2>
          </div>

        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <h2 className="text-xl font-semibold text-slate-800">
            All Tasks
          </h2>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-slate-300 rounded-lg px-4 py-2 bg-white"
          >
            <option value="all">All Tasks</option>
            <option value="todo">To Do</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {/* Task List */}
        {filteredTasks.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-slate-700">
              No tasks found
            </h3>

            <p className="text-slate-500 mt-2">
              Your tasks will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">

            {filteredTasks.map((task) => (
              <div
                key={task._id}
                className="bg-white rounded-xl p-5 shadow-sm border border-slate-100"
              >
                <div className="flex flex-wrap justify-between gap-4">

                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">
                      {task.title}
                    </h3>

                    <p className="text-sm text-slate-500 mt-1">
                      {task.projectName}
                    </p>

                    <p className="text-slate-600 mt-3">
                      {task.description || 'No description provided.'}
                    </p>
                  </div>

                  <div className="flex flex-col items-start gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        statusStyle[task.status] || 'bg-gray-100'
                      }`}
                    >
                      {task.status}
                    </span>

                    <span
                      className={`text-sm font-semibold ${
                        priorityStyle[task.priority] || ''
                      }`}
                    >
                      {task.priority} priority
                    </span>
                  </div>

                </div>

                <div className="text-sm text-slate-500 mt-4">
                  Due date:{' '}
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : 'Not set'}
                </div>

                {/* Edit and Delete Buttons */}
                <div className="flex gap-3 mt-5 pt-4 border-t border-slate-100">

                  <button
                    onClick={() => handleEditClick(task)}
                    className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDeleteTask(task)}
                    disabled={deletingTask === task._id}
                    className="text-red-600 hover:text-red-800 disabled:opacity-50 font-medium text-sm"
                  >
                    {deletingTask === task._id
                      ? 'Deleting...'
                      : 'Delete'}
                  </button>

                </div>
              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}

export default MyTasks;
