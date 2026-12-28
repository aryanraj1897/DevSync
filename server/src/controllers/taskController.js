
import Task from '../models/Task.js';
import Project from '../models/Project.js';
import { getIO } from '../config/socket.js';

// Check whether the user belongs to a project
const checkProjectMembership = async (projectId, userId) => {
  return Project.findOne({
    _id: projectId,
    members: userId,
  });
};

// Populate task details
const populateTask = async (task) => {
  await task.populate('createdBy', 'name email');
  await task.populate('assignedTo', 'name email');
  await task.populate('comments.user', 'name email');

  return task;
};

// Create a task
export const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      assignedTo,
      priority,
      status,
      dueDate,
    } = req.body;

    const { projectId } = req.params;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    const task = await Task.create({
      title,
      description,
      project: projectId,
      createdBy: req.user._id,
      assignedTo: assignedTo || null,
      priority,
      status,
      dueDate: dueDate || null,
    });

    await populateTask(task);

    getIO()
      .to(`project:${projectId}`)
      .emit('taskCreated', {
        projectId,
        task,
        message: `${req.user.name} created a task.`,
      });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task,
    });
  } catch (error) {
    console.error('Create task error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all tasks in a project
export const getTasks = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    const tasks = await Task.find({
      project: projectId,
    })
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .populate('comments.user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error('Get tasks error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Update a task
export const updateTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      project: projectId,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const allowedFields = [
      'title',
      'description',
      'assignedTo',
      'priority',
      'status',
      'dueDate',
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    });

    await task.save();
    await populateTask(task);

    getIO()
      .to(`project:${projectId}`)
      .emit('taskUpdated', {
        projectId,
        task,
        message: `${req.user.name} updated a task.`,
      });

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task,
    });
  } catch (error) {
    console.error('Update task error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete a task
export const deleteTask = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    const task = await Task.findOneAndDelete({
      _id: taskId,
      project: projectId,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    getIO()
      .to(`project:${projectId}`)
      .emit('taskDeleted', {
        projectId,
        taskId,
        message: `${req.user.name} deleted a task.`,
      });

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    console.error('Delete task error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Add a comment to a task
export const addTaskComment = async (req, res) => {
  try {
    const { projectId, taskId } = req.params;
    const { text } = req.body;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot be empty.',
      });
    }

    if (text.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 1000 characters.',
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      project: projectId,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    task.comments.push({
      text: text.trim(),
      user: req.user._id,
    });

    await task.save();
    await populateTask(task);

    const newComment = task.comments[task.comments.length - 1];

    getIO()
      .to(`project:${projectId}`)
      .emit('taskCommentAdded', {
        projectId,
        taskId,
        comment: newComment,
        message: `${req.user.name} commented on a task.`,
      });

    return res.status(201).json({
      success: true,
      message: 'Comment added successfully.',
      comment: newComment,
      task,
    });
  } catch (error) {
    console.error('Add task comment error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete a comment
export const deleteTaskComment = async (req, res) => {
  try {
    const { projectId, taskId, commentId } = req.params;

    const project = await checkProjectMembership(
      projectId,
      req.user._id
    );

    if (!project) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this project.',
      });
    }

    const task = await Task.findOne({
      _id: taskId,
      project: projectId,
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found.',
      });
    }

    const comment = task.comments.id(commentId);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.',
      });
    }

    // Users can delete only their own comments
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own comments.',
      });
    }

    task.comments.pull(commentId);

    await task.save();
    await populateTask(task);

    getIO()
      .to(`project:${projectId}`)
      .emit('taskCommentDeleted', {
        projectId,
        taskId,
        commentId,
        message: `${req.user.name} deleted a comment.`,
      });

    return res.status(200).json({
      success: true,
      message: 'Comment deleted successfully.',
      task,
    });
  } catch (error) {
    console.error('Delete task comment error:', error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
