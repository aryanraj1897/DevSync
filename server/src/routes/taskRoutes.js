
import express from 'express';

import {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
  addTaskComment,
  deleteTaskComment,
} from '../controllers/taskController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Create a task inside a project
router.post('/:projectId', createTask);

// Get all tasks of a project
router.get('/:projectId', getTasks);

// Add a comment to a task
router.post('/:projectId/:taskId/comments', addTaskComment);

// Delete a comment
router.delete(
  '/:projectId/:taskId/comments/:commentId',
  deleteTaskComment
);

// Update a task
router.put('/:projectId/:taskId', updateTask);

// Delete a task
router.delete('/:projectId/:taskId', deleteTask);

export default router;
