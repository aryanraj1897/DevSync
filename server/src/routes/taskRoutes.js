import express from 'express';

import {
  createTask,
  getTasks,
  updateTask,
  deleteTask,
} from '../controllers/taskController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Create a task inside a project
router.post('/:projectId', createTask);

// Get all tasks of a project
router.get('/:projectId', getTasks);

// Update a task
router.put('/:projectId/:taskId', updateTask);

// Delete a task
router.delete('/:projectId/:taskId', deleteTask);

export default router;