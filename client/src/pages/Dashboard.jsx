
import { useEffect, useState } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Users,
  Settings,
  LogOut,
  Plus,
  Search,
  Bell,
  MoreHorizontal,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  CircleDot,
  Layers,
  Menu,
  X,
  Sparkles,
  TrendingUp,
  Activity,
} from 'lucide-react';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

import { getMe, logout } from '../features/auth/authService';

import {
  getProjects,
  updateProject,
  deleteProject,
} from '../features/projects/projectService';

import { getTasks } from '../features/tasks/taskService';

import CreateProject from '../features/projects/CreateProject';
import EditProject from '../features/projects/EditProject';

const COLORS = ['#a78bfa', '#34d399', '#fbbf24'];

function Dashboard() {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [projectError, setProjectError] = useState('');
  const [taskError, setTaskError] = useState('');
  const [actionError, setActionError] = useState('');

  const [taskStats, setTaskStats] = useState({
    active: 0,
    completed: 0,
  });

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = useNavigate();

  // Fetch user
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

  // Fetch projects and tasks
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const response = await getProjects();
        const projectList = response.projects || [];

        setProjects(projectList);

        const taskResponses = await Promise.allSettled(
          projectList.map((project) => getTasks(project._id))
        );

        let activeCount = 0;
        let completedCount = 0;
        let failedRequests = 0;

        taskResponses.forEach((result) => {
          if (result.status === 'rejected') {
            failedRequests++;
            return;
          }

          const tasks = result.value.tasks || [];

          tasks.forEach((task) => {
            if (
              task.status === 'todo' ||
              task.status === 'in-progress'
            ) {
              activeCount++;
            }

            if (task.status === 'completed') {
              completedCount++;
            }
          });
        });

        setTaskStats({
          active: activeCount,
          completed: completedCount,
        });

        if (failedRequests > 0) {
          setTaskError(
            'Some project task statistics could not be loaded.'
          );
        }
      } catch (error) {
        setProjectError(
          error.response?.data?.message || 'Unable to load projects.'
        );
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // Logout
  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  // Create project
  const handleProjectCreated = (newProject) => {
    setProjects((previous) => [newProject, ...previous]);
  };

  // Update project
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

  // Delete project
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

  // Navigation
  const navItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      name: 'My Projects',
      path: '/projects',
      icon: FolderKanban,
    },
    {
      name: 'My Tasks',
      path: '/tasks',
      icon: CheckSquare,
    },
    {
      name: 'Team Members',
      path: '/team',
      icon: Users,
    },
  ];

  // User initials
  const getInitials = (name) =>
    name?.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'U';

  // Project status colors
  const getStatusStyle = (status) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'completed':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'on hold':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  // Chart data
  const taskChartData = [
    { name: 'Active', tasks: taskStats.active },
    { name: 'Completed', tasks: taskStats.completed },
  ];

  const projectStatusData = [
    {
      name: 'Active',
      value: projects.filter(
        (project) => project.status?.toLowerCase() === 'active'
      ).length,
    },
    {
      name: 'Completed',
      value: projects.filter(
        (project) => project.status?.toLowerCase() === 'completed'
      ).length,
    },
    {
      name: 'On Hold',
      value: projects.filter(
        (project) => project.status?.toLowerCase() === 'on hold'
      ).length,
    },
  ].filter((item) => item.value > 0);

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1020] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#0b1020] text-slate-100 flex">

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-[#101729] border-r border-slate-800/80 flex flex-col transition-transform duration-300 ${
          sidebarOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-20 px-7 flex items-center justify-between border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Layers size={23} className="text-white" />
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-white">
                Dev<span className="text-purple-400">Sync</span>
              </h1>
              <p className="text-[10px] tracking-[2px] text-slate-500 uppercase">
                Workspace
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400"
          >
            <X size={22} />
          </button>
        </div>

        <div className="px-5 pt-8 flex-1">
          <p className="text-[11px] font-bold tracking-[2px] text-slate-500 uppercase px-3 mb-4">
            Workspace
          </p>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${
                      isActive
                        ? 'bg-purple-500/15 text-purple-300 border border-purple-500/20'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-white border border-transparent'
                    }`
                  }
                >
                  <Icon size={19} />
                  <span className="text-sm font-medium">{item.name}</span>
                </NavLink>
              );
            })}
          </nav>

          <p className="text-[11px] font-bold tracking-[2px] text-slate-500 uppercase px-3 mt-10 mb-4">
            Preferences
          </p>

          <NavLink
            to="/settings"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3.5 rounded-xl ${
                isActive
                  ? 'bg-purple-500/15 text-purple-300 border border-purple-500/20'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Settings size={19} />
            <span className="text-sm font-medium">Settings</span>
          </NavLink>
        </div>

        <div className="p-5 border-t border-slate-800/80">
          <div className="bg-gradient-to-br from-purple-500/15 to-indigo-500/10 border border-purple-500/20 rounded-2xl p-4 mb-5">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={17} className="text-purple-400" />
              <span className="text-sm font-semibold text-white">
                Stay productive
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-5">
              Organize your projects and accomplish more with DevSync.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center font-bold text-sm">
              {getInitials(user.name)}
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {user.name}
              </p>
              <p className="text-xs text-slate-500 truncate">
                {user.email}
              </p>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">

        {/* Header */}
        <header className="h-20 px-5 md:px-8 border-b border-slate-800/80 flex items-center justify-between bg-[#0b1020]/90">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-slate-300"
            >
              <Menu size={23} />
            </button>

            <div>
              <p className="text-xs text-slate-500">
                Workspace / Overview
              </p>
              <h2 className="text-lg font-bold text-white">Dashboard</h2>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
            <div className="hidden md:flex items-center gap-2 bg-[#151d30] border border-slate-800 rounded-xl px-3 py-2 w-56">
              <Search size={17} className="text-slate-500" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent border-none outline-none text-sm w-full p-0 focus:ring-0"
                onKeyDown={(event) => {
                  if (event.key === 'Enter') navigate('/projects');
                }}
              />
            </div>

            <button
              className="relative p-2.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl"
              title="Notifications"
            >
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-purple-500 rounded-full border-2 border-[#0b1020]" />
            </button>

            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-sm font-bold">
              {getInitials(user.name)}
            </div>
          </div>
        </header>

        <div className="p-5 md:p-8 max-w-[1600px] mx-auto">

          {/* Welcome */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-9">
            <div>
              <p className="text-purple-400 text-sm font-medium mb-2">
                YOUR WORKSPACE AT A GLANCE
              </p>

              <h1 className="text-2xl md:text-3xl font-bold text-white">
                Welcome back, {user.name?.split(' ')[0]} 👋
              </h1>

              <p className="text-slate-400 text-sm mt-2">
                Here's what's happening with your projects today.
              </p>
            </div>

            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 px-5 py-3 rounded-xl text-sm font-semibold text-white shadow-lg shadow-purple-500/20 transition hover:-translate-y-0.5"
            >
              <Plus size={19} />
              Create Project
            </button>
          </section>

          {/* Statistics cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 mb-8">
            {[
              {
                title: 'Total Projects',
                value: projects.length,
                description: 'Your workspace projects',
                icon: FolderKanban,
                color: 'purple',
              },
              {
                title: 'Active Tasks',
                value: taskStats.active,
                description: 'To Do + In Progress',
                icon: Clock,
                color: 'blue',
              },
              {
                title: 'Completed Tasks',
                value: taskStats.completed,
                description: 'Successfully completed',
                icon: CheckCircle2,
                color: 'emerald',
              },
            ].map((stat, index) => {
              const Icon = stat.icon;

              return (
                <motion.div
                  key={stat.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="bg-[#151d30] border border-slate-800 rounded-2xl p-6 hover:border-purple-500/40 transition"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm text-slate-400">
                        {stat.title}
                      </p>

                      <h3 className="text-3xl font-bold text-white mt-3">
                        {projectsLoading ? '...' : stat.value}
                      </h3>
                    </div>

                    <div className={`w-12 h-12 rounded-xl bg-${stat.color}-500/15 text-${stat.color}-400 flex items-center justify-center`}>
                      <Icon size={23} />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-5 text-xs text-slate-500">
                    <TrendingUp size={15} />
                    {stat.description}
                  </div>
                </motion.div>
              );
            })}
          </section>

          {/* Error messages */}
          {actionError && (
            <div className="mb-5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {actionError}
            </div>
          )}

          {taskError && (
            <div className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm">
              {taskError}
            </div>
          )}

          {/* Analytics */}
          <section className="mb-8">
            <div className="flex items-center gap-2 mb-5">
              <Activity size={20} className="text-purple-400" />
              <h3 className="text-lg font-bold text-white">
                Workspace Analytics
              </h3>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

              {/* Task chart */}
              <div className="bg-[#151d30] border border-slate-800 rounded-2xl p-5 md:p-7">
                <h4 className="text-white font-semibold">
                  Task Overview
                </h4>

                <p className="text-xs text-slate-500 mt-1 mb-6">
                  Current active and completed tasks
                </p>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={taskChartData}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#263247"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#94a3b8"
                        tickLine={false}
                      />

                      <YAxis
                        stroke="#94a3b8"
                        allowDecimals={false}
                        tickLine={false}
                      />

                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#101729',
                          border: '1px solid #334155',
                          borderRadius: '12px',
                          color: '#fff',
                        }}
                      />

                      <Bar
                        dataKey="tasks"
                        fill="#a78bfa"
                        radius={[8, 8, 0, 0]}
                        barSize={55}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Project chart */}
              <div className="bg-[#151d30] border border-slate-800 rounded-2xl p-5 md:p-7">
                <h4 className="text-white font-semibold">
                  Project Distribution
                </h4>

                <p className="text-xs text-slate-500 mt-1 mb-4">
                  Projects grouped by current status
                </p>

                <div className="h-64">
                  {projectsLoading ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                      Loading chart...
                    </div>
                  ) : projectStatusData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-slate-500 text-sm">
                      No project status data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={projectStatusData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={5}
                        >
                          {projectStatusData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#101729',
                            border: '1px solid #334155',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />

                        <Legend
                          verticalAlign="bottom"
                          formatter={(value) => (
                            <span style={{ color: '#cbd5e1' }}>
                              {value}
                            </span>
                          )}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Recent projects */}
          <section className="bg-[#151d30] border border-slate-800 rounded-2xl p-5 md:p-7">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
              <div>
                <h3 className="text-lg font-bold text-white">
                  Recent Projects
                </h3>

                <p className="text-sm text-slate-500 mt-1">
                  Manage and track your ongoing projects.
                </p>
              </div>

              <button
                onClick={() => navigate('/projects')}
                className="text-sm text-purple-400 hover:text-purple-300 font-medium flex items-center gap-2"
              >
                View All Projects
                <ArrowUpRight size={16} />
              </button>
            </div>

            {projectsLoading ? (
              <div className="py-12 text-center text-slate-400">
                Loading your projects...
              </div>
            ) : projectError ? (
              <p className="text-red-400 text-sm py-5">
                {projectError}
              </p>
            ) : projects.length === 0 ? (
              <div className="text-center py-12">
                <FolderKanban
                  size={32}
                  className="text-purple-400 mx-auto mb-4"
                />

                <h4 className="text-white font-semibold">
                  No projects yet
                </h4>

                <p className="text-sm text-slate-500 mt-2 mb-5">
                  Create your first project to get started.
                </p>

                <button
                  onClick={() => setShowCreateForm(true)}
                  className="primary-button"
                >
                  <Plus size={16} className="inline mr-2" />
                  Create Your First Project
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {projects.slice(0, 6).map((project, index) => (
                  <motion.div
                    key={project._id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.06 }}
                    className="group bg-[#101729] border border-slate-800 rounded-xl p-5 hover:border-purple-500/40 transition"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 shrink-0 rounded-xl bg-purple-500/15 border border-purple-500/20 flex items-center justify-center">
                          <FolderKanban
                            size={21}
                            className="text-purple-400"
                          />
                        </div>

                        <div className="min-w-0">
                          <h4 className="font-semibold text-white truncate">
                            {project.name}
                          </h4>

                          <p className="text-xs text-slate-500 mt-1">
                            Created{' '}
                            {project.createdAt
                              ? new Date(project.createdAt).toLocaleDateString()
                              : 'Recently'}
                          </p>
                        </div>
                      </div>

                      <button
                        onClick={() => setEditingProject(project)}
                        className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800"
                        title="Edit project"
                      >
                        <MoreHorizontal size={19} />
                      </button>
                    </div>

                    <p className="text-sm text-slate-400 mt-5 leading-6 line-clamp-2 min-h-[48px]">
                      {project.description || 'No description provided.'}
                    </p>

                    <div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-800">
                      <span
                        className={`text-xs px-3 py-1.5 rounded-full border font-medium ${getStatusStyle(project.status)}`}
                      >
                        {project.status || 'Not specified'}
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setEditingProject(project)}
                          className="text-xs font-medium text-slate-400 hover:text-purple-400"
                        >
                          Edit
                        </button>

                        <span className="text-slate-700">|</span>

                        <button
                          onClick={() => handleProjectDeleted(project._id)}
                          className="text-xs font-medium text-slate-400 hover:text-red-400"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </section>

          {/* Quick actions and account */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">

            <div className="bg-[#151d30] border border-slate-800 rounded-2xl p-6">
              <h3 className="font-bold text-white mb-5">
                Quick Actions
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="flex flex-col items-center gap-3 p-5 rounded-xl bg-[#101729] border border-slate-800 hover:border-purple-500/40 transition"
                >
                  <Plus size={23} className="text-purple-400" />
                  <span className="text-xs text-slate-300 font-medium">
                    New Project
                  </span>
                </button>

                <button
                  onClick={() => navigate('/tasks')}
                  className="flex flex-col items-center gap-3 p-5 rounded-xl bg-[#101729] border border-slate-800 hover:border-blue-500/40 transition"
                >
                  <CheckSquare size={23} className="text-blue-400" />
                  <span className="text-xs text-slate-300 font-medium">
                    View Tasks
                  </span>
                </button>

                <button
                  onClick={() => navigate('/team')}
                  className="flex flex-col items-center gap-3 p-5 rounded-xl bg-[#101729] border border-slate-800 hover:border-emerald-500/40 transition"
                >
                  <Users size={23} className="text-emerald-400" />
                  <span className="text-xs text-slate-300 font-medium">
                    Manage Team
                  </span>
                </button>

                <button
                  onClick={() => navigate('/settings')}
                  className="flex flex-col items-center gap-3 p-5 rounded-xl bg-[#101729] border border-slate-800 hover:border-amber-500/40 transition"
                >
                  <Settings size={23} className="text-amber-400" />
                  <span className="text-xs text-slate-300 font-medium">
                    Settings
                  </span>
                </button>
              </div>
            </div>

            <div className="bg-[#151d30] border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-bold text-white">
                  Account Information
                </h3>

                <button
                  onClick={() => navigate('/settings')}
                  className="text-purple-400 hover:text-purple-300 text-xs font-medium"
                >
                  Manage
                </button>
              </div>

              <div className="flex items-center gap-4 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-lg font-bold">
                  {getInitials(user.name)}
                </div>

                <div className="min-w-0">
                  <h4 className="font-semibold text-white">
                    {user.name}
                  </h4>

                  <p className="text-xs text-slate-400 mt-1 break-all">
                    {user.email}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4">
                <p className="text-xs text-slate-500">
                  Welcome to your DevSync workspace. Manage your projects,
                  tasks and team collaboration from one place.
                </p>
              </div>
            </div>
          </section>

          <footer className="text-center text-xs text-slate-600 py-8">
            © {new Date().getFullYear()} DevSync. Built for better collaboration.
          </footer>
        </div>
      </main>

      {/* Create project modal */}
      {showCreateForm && (
        <CreateProject
          onProjectCreated={handleProjectCreated}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {/* Edit project modal */}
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
