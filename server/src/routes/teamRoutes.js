
import express from 'express';

import {
  getTeamMembers,
  addTeamMember,
  removeTeamMember,
} from '../controllers/teamController.js';

import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

// Get all team members
router.get('/:projectId', getTeamMembers);

// Add a team member
router.post('/:projectId', addTeamMember);

// Remove a team member
router.delete('/:projectId/:memberId', removeTeamMember);

export default router;
