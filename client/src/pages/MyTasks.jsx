
import { useEffect, useState } from 'react';

import {
  DndContext,
  PointerSensor,
  closestCorners,
  useDroppable,
  useDraggable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import { CSS } from '@dnd-kit/utilities';
import { motion } from 'framer-motion';

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  CalendarDays,
  GripVertical,
  ListTodo,
  Clock3,
  CheckCircle2,
  AlertCircle,
  X,
  FolderKanban,
  MessageCircle,
} from 'lucide-react';

import { getProjects } from '../features/projects/projectService';

import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../features/tasks/taskService';

import TaskComments from '../features/tasks/TaskComments';

import { connectSocket } from '../services/socket';

const columns = [
  {
    id: 'todo',
    title: 'To Do',
    icon: ListTodo,
    color: 'text-slate-400',
    dot: 'bg-slate-400',
  },
  {
    id: 'in-progress',
    title: 'In Progress',
    icon: Clock3,
    color: 'text-blue-400',
    dot: 'bg-blue-400',
  },
  {
    id: 'completed',
    title: 'Completed',
    icon: CheckCircle2,
    color: 'text-emerald-400',
    dot: 'bg-emerald-400',
  },
];

const priorityStyles = {
  low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  high: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

function formatDate(date) {
  if (!date) return 'No due date';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function isOverdue(date, status) {
  if (!date || status === 'completed') return false;

  const due = new Date(date);
  const today = new Date();

  due.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return due < today;
}

// Individual draggable task card
function TaskCard({
  task,
  onEdit,
  onDelete,
  onComments,
  deletingTask,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({
    id: task._id,
    data: { task },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  };

  const overdue = isOverdue(task.dueDate, task.status);
  const commentCount = task.comments?.length || 0;

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: isDragging ? 0.4 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className="rounded-xl border border-slate-700/70 bg-[#151c2e] p-4 shadow-sm transition-colors hover:border-violet-500/40 hover:bg-[#192238]"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="break-words font-semibold leading-6 text-slate-100">
          {task.title}
        </h3>

        <button
          type="button"
          {...attributes}
          {...listeners}
          className="shrink-0 cursor-grab rounded-md p-1 text-slate-500 hover:bg-slate-700 hover:text-slate-200 active:cursor-grabbing"
          title="Drag to change status"
          aria-label={`Drag ${task.title}`}
        >
          <GripVertical size={18} />
        </button>
      </div>

      <p className="mt-2 break-words text-sm leading-5 text-slate-400">
        {task.description || 'No description provided.'}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${
            priorityStyles[task.priority] || priorityStyles.medium
          }`}
        >
          {task.priority || 'medium'} priority
        </span>

        {overdue && (
          <span className="flex items-center gap-1 rounded-full border border-rose-500/20 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-400">
            <AlertCircle size={12} />
            Overdue
          </span>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-700/70 pt-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <FolderKanban size={13} />
            <span className="truncate">
              {task.projectName || 'Project'}
            </span>
          </p>

          <p
            className={`mt-2 flex items-center gap-1.5 text-xs ${
              overdue ? 'text-rose-400' : 'text-slate-500'
            }`}
          >
            <CalendarDays size={13} />
            {formatDate(task.dueDate)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onComments(task)}
            className="flex items-center gap-1.5 rounded-lg p-2 text-slate-400 transition hover:bg-violet-500/10 hover:text-violet-400"
            title="View comments"
          >
            <MessageCircle size={16} />
            <span className="text-xs">{commentCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onEdit(task)}
            className="rounded-lg p-2 text-slate-400 hover:bg-blue-500/10 hover:text-blue-400"
            title="Edit task"
          >
            <Pencil size={15} />
          </button>

          <button
            type="button"
            onClick={() => onDelete(task)}
            disabled={deletingTask === task._id}
            className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 disabled:opacity-40"
            title="Delete task"
          >
            {deletingTask === task._id ? (
              <span className="text-xs">...</span>
            ) : (
              <Trash2 size={15} />
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// Droppable Kanban column
function TaskColumn({
  column,
  tasks,
  onEdit,
  onDelete,
  onComments,
  deletingTask,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.id,
  });

  const Icon = column.icon;

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[350px] rounded-2xl border p-3 transition-colors ${
        isOver
          ? 'border-violet-500/60 bg-violet-500/5'
          : 'border-slate-800 bg-[#101728]'
      }`}
    >
      <div className="mb-4 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Icon size={18} className={column.color} />

          <h2 className="font-semibold text-slate-200">
            {column.title}
          </h2>

          <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-400">
            {tasks.length}
          </span>
        </div>

        <span className={`h-2 w-2 rounded-full ${column.dot}`} />
      </div>

      <div className="space-y-3">
        {tasks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center">
            <p className="text-sm text-slate-500">
              Drop tasks here
            </p>
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={onEdit}
              onDelete={onDelete}
              onComments={onComments}
              deletingTask={deletingTask}
            />
          ))
        )}
      </div>
    </div>
  );
}

function MyTasks() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [liveMessage, setLiveMessage] = useState('');

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');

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

  const [editingTask, setEditingTask] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  const [deletingTask, setDeletingTask] = useState('');
  const [movingTask, setMovingTask] = useState('');

  const [commentTask, setCommentTask] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    })
  );

  // Add or update task without duplicates
  const upsertTask = (newTask) => {
    if (!newTask?._id) return;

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

  // Update task after adding or deleting a comment
  const handleCommentsUpdated = (updatedTask) => {
    if (!updatedTask || !commentTask) return;

    const mergedTask = {
      ...commentTask,
      ...updatedTask,
      projectId: commentTask.projectId,
      projectName: commentTask.projectName,
    };

    upsertTask(mergedTask);
    setCommentTask(mergedTask);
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

  // Socket.IO real-time task and comment events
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

      setCommentTask((currentTask) =>
        currentTask?._id === data.taskId ? null : currentTask
      );

      setLiveMessage(data.message || 'A task was deleted.');
    };

    // Handle comment events
    const handleTaskCommentEvent = (data, message) => {
      const updatedTask =
        data?.task || data?.updatedTask || data;

      if (!updatedTask?._id) return;

      setTasks((previousTasks) => {
        const existingTask = previousTasks.find(
          (task) => task._id === updatedTask._id
        );

        if (!existingTask) return previousTasks;

        return previousTasks.map((task) =>
          task._id === updatedTask._id
            ? { ...task, ...updatedTask }
            : task
        );
      });

      setCommentTask((currentTask) => {
        if (currentTask?._id !== updatedTask._id) {
          return currentTask;
        }

        return {
          ...currentTask,
          ...updatedTask,
        };
      });

      setLiveMessage(message);
    };

    const handleTaskCommentAdded = (data) => {
      handleTaskCommentEvent(
        data,
        'A new comment was added to a task.'
      );
    };

    const handleTaskCommentDeleted = (data) => {
      handleTaskCommentEvent(
        data,
        'A task comment was deleted.'
      );
    };

    socket.on('connect', joinProjectRooms);

    socket.on('taskCreated', handleTaskCreated);
    socket.on('taskUpdated', handleTaskUpdated);
    socket.on('taskDeleted', handleTaskDeleted);

    socket.on('taskCommentAdded', handleTaskCommentAdded);
    socket.on('taskCommentDeleted', handleTaskCommentDeleted);

    if (socket.connected) {
      joinProjectRooms();
    }

    return () => {
      socket.off('connect', joinProjectRooms);

      socket.off('taskCreated', handleTaskCreated);
      socket.off('taskUpdated', handleTaskUpdated);
      socket.off('taskDeleted', handleTaskDeleted);

      socket.off('taskCommentAdded', handleTaskCommentAdded);
      socket.off('taskCommentDeleted', handleTaskCommentDeleted);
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

      const response = await createTask(selectedProject, {
        ...formData,
        dueDate: formData.dueDate || null,
      });

      const createdTask = response.task || response.data?.task;

      if (!createdTask) {
        throw new Error(
          'Task was created, but no task data was returned.'
        );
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
        previousTasks.filter((item) => item._id !== task._id)
      );

      if (commentTask?._id === task._id) {
        setCommentTask(null);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to delete task.'
      );
    } finally {
      setDeletingTask('');
    }
  };

  // Drag and drop
  const handleDragEnd = async (event) => {
    const { active, over } = event;

    if (!over) return;

    const task = tasks.find((item) => item._id === active.id);
    const newStatus = over.id;

    if (!task || !columns.some((column) => column.id === newStatus)) {
      return;
    }

    if (task.status === newStatus) return;

    try {
      setMovingTask(task._id);
      setError('');

      const response = await updateTask(
        task.projectId,
        task._id,
        { status: newStatus }
      );

      const updatedTask = response.task || response.data?.task;

      upsertTask({
        ...task,
        ...(updatedTask || {}),
        status: newStatus,
      });

      setLiveMessage(`Task moved to ${newStatus.replace('-', ' ')}.`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not move the task. Please try again.'
      );
    } finally {
      setMovingTask('');
    }
  };

  // Search and project filtering
  const visibleTasks = tasks.filter((task) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      task.title?.toLowerCase().includes(searchText) ||
      task.description?.toLowerCase().includes(searchText);

    const matchesProject =
      projectFilter === 'all' ||
      task.projectId === projectFilter;

    return matchesSearch && matchesProject;
  });

  const getColumnTasks = (status) =>
    visibleTasks.filter((task) => task.status === status);

  const totalTasks = tasks.length;

  const todoCount = tasks.filter(
    (task) => task.status === 'todo'
  ).length;

  const progressCount = tasks.filter(
    (task) => task.status === 'in-progress'
  ).length;

  const completedCount = tasks.filter(
    (task) => task.status === 'completed'
  ).length;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b1020]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-violet-500/20 border-t-violet-500" />

          <p className="mt-4 text-sm text-slate-400">
            Loading your tasks...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1020] px-4 py-7 text-slate-100 md:px-8 md:py-10">
      <div className="mx-auto max-w-[1500px]">

        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-violet-400">
              <ListTodo size={16} />
              Workspace / Tasks
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
              My Tasks
            </h1>

            <p className="mt-2 text-sm text-slate-400 md:text-base">
              Organize your work and keep your projects moving.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowCreateForm(true);
              setEditingTask(null);
              setCreateError('');
            }}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 font-semibold text-white shadow-lg shadow-violet-900/20 transition hover:bg-violet-500"
          >
            <Plus size={18} />
            Create Task
          </button>
        </div>

        {/* Notifications */}
        {liveMessage && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-blue-500/20 bg-blue-500/10 p-3 text-sm text-blue-300">
            <span>{liveMessage}</span>

            <button
              type="button"
              onClick={() => setLiveMessage('')}
              aria-label="Dismiss notification"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {/* Create and Edit Form */}
        {(showCreateForm || editingTask) && (
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={editingTask ? handleUpdateTask : handleCreateTask}
            className="mb-8 rounded-2xl border border-slate-700 bg-[#151c2e] p-5 shadow-xl md:p-7"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  {editingTask ? 'Edit Task' : 'Create New Task'}
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                  {editingTask
                    ? 'Update the details of your task.'
                    : 'Add a new task to one of your projects.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingTask(null);
                }}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-700 hover:text-white"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            {(createError || editError) && (
              <p className="mb-4 text-sm text-rose-400">
                {editingTask ? editError : createError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              {/* Task Title */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Task Title
                </label>

                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={editingTask ? editingTask.title : formData.title}
                  onChange={(e) => {
                    if (editingTask) {
                      setEditingTask({
                        ...editingTask,
                        title: e.target.value,
                      });
                    } else {
                      setFormData({
                        ...formData,
                        title: e.target.value,
                      });
                    }
                  }}
                  placeholder="Enter task title"
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500"
                />
              </div>

              {/* Project */}
              {!editingTask && (
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Project
                  </label>

                  <select
                    required
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none focus:border-violet-500"
                  >
                    <option value="">Select Project</option>

                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Priority */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Priority
                </label>

                <select
                  value={editingTask ? editingTask.priority : formData.priority}
                  onChange={(e) => {
                    if (editingTask) {
                      setEditingTask({
                        ...editingTask,
                        priority: e.target.value,
                      });
                    } else {
                      setFormData({
                        ...formData,
                        priority: e.target.value,
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none focus:border-violet-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Status
                </label>

                <select
                  value={editingTask ? editingTask.status : formData.status}
                  onChange={(e) => {
                    if (editingTask) {
                      setEditingTask({
                        ...editingTask,
                        status: e.target.value,
                      });
                    } else {
                      setFormData({
                        ...formData,
                        status: e.target.value,
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none focus:border-violet-500"
                >
                  <option value="todo">To Do</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              {/* Due Date */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Due Date
                </label>

                <input
                  type="date"
                  value={editingTask ? editingTask.dueDate : formData.dueDate}
                  onChange={(e) => {
                    if (editingTask) {
                      setEditingTask({
                        ...editingTask,
                        dueDate: e.target.value,
                      });
                    } else {
                      setFormData({
                        ...formData,
                        dueDate: e.target.value,
                      });
                    }
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none focus:border-violet-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Description
                </label>

                <textarea
                  rows={2}
                  value={
                    editingTask
                      ? editingTask.description
                      : formData.description
                  }
                  onChange={(e) => {
                    if (editingTask) {
                      setEditingTask({
                        ...editingTask,
                        description: e.target.value,
                      });
                    } else {
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      });
                    }
                  }}
                  placeholder="Describe the task..."
                  className="w-full resize-y rounded-xl border border-slate-700 bg-[#0b1020] px-4 py-3 text-white outline-none placeholder:text-slate-600 focus:border-violet-500"
                />
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={creating || updating}
                className="rounded-xl bg-violet-600 px-5 py-2.5 font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating
                  ? 'Creating...'
                  : updating
                    ? 'Saving...'
                    : editingTask
                      ? 'Save Changes'
                      : 'Create Task'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setEditingTask(null);
                }}
                className="rounded-xl border border-slate-700 px-5 py-2.5 font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Cancel
              </button>
            </div>
          </motion.form>
        )}

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Total Tasks',
              value: totalTasks,
              icon: ListTodo,
              color: 'text-violet-400',
              bg: 'bg-violet-500/10',
            },
            {
              label: 'To Do',
              value: todoCount,
              icon: AlertCircle,
              color: 'text-slate-300',
              bg: 'bg-slate-500/10',
            },
            {
              label: 'In Progress',
              value: progressCount,
              icon: Clock3,
              color: 'text-blue-400',
              bg: 'bg-blue-500/10',
            },
            {
              label: 'Completed',
              value: completedCount,
              icon: CheckCircle2,
              color: 'text-emerald-400',
              bg: 'bg-emerald-500/10',
            },
          ].map((stat, index) => {
            const Icon = stat.icon;

            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.07 }}
                className="rounded-2xl border border-slate-800 bg-[#151c2e] p-4 md:p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-400 md:text-sm">
                    {stat.label}
                  </p>

                  <div className={`rounded-xl p-2 ${stat.bg} ${stat.color}`}>
                    <Icon size={18} />
                  </div>
                </div>

                <h2 className="mt-3 text-2xl font-bold text-white md:text-3xl">
                  {stat.value}
                </h2>
              </motion.div>
            );
          })}
        </div>

        {/* Search and Project Filter */}
        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title or description..."
              className="w-full rounded-xl border border-slate-800 bg-[#151c2e] py-3 pl-11 pr-4 text-sm text-white outline-none placeholder:text-slate-500 focus:border-violet-500"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-xl border border-slate-800 bg-[#151c2e] px-4 py-3 text-sm text-slate-200 outline-none focus:border-violet-500"
          >
            <option value="all">All Projects</option>

            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>

        {/* Kanban Board */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-white">
            Task Board
          </h2>

          <p className="text-xs text-slate-500">
            Drag a task using its grip icon to change its status.
          </p>
        </div>

        {movingTask && (
          <p className="mb-3 text-sm text-violet-300">
            Updating task status...
          </p>
        )}

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {columns.map((column) => (
              <TaskColumn
                key={column.id}
                column={column}
                tasks={getColumnTasks(column.id)}
                onEdit={handleEditClick}
                onDelete={handleDeleteTask}
                onComments={setCommentTask}
                deletingTask={deletingTask}
              />
            ))}
          </div>
        </DndContext>

        {visibleTasks.length === 0 && (
          <div className="mt-5 rounded-2xl border border-slate-800 bg-[#151c2e] p-8 text-center">
            <ListTodo
              size={32}
              className="mx-auto text-slate-600"
            />

            <h3 className="mt-3 font-semibold text-slate-200">
              No tasks found
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or project filter, or create a new task.
            </p>
          </div>
        )}
      </div>

      {/* Task Comments Modal */}
      {commentTask && (
        <TaskComments
          task={commentTask}
          onClose={() => setCommentTask(null)}
          onCommentsUpdated={handleCommentsUpdated}
        />
      )}
    </div>
  );
}

export default MyTasks;
