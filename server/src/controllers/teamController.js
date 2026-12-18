
import Project from '../models/Project.js';
import User from '../models/User.js';

// Get all members of a project
export const getTeamMembers = async (req, res) => {
  try {
    const { projectId } = req.params;

    const project = await Project.findOne({
      _id: projectId,
      members: req.user._id,
    }).populate('members', 'name email avatar');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or access denied.',
      });
    }

    return res.status(200).json({
      success: true,
      count: project.members.length,
      members: project.members,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Add a member using their registered email
export const addTeamMember = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or you are not the owner.',
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No registered user found with this email.',
      });
    }

    if (project.members.some(
      (member) => member.equals(user._id)
    )) {
      return res.status(409).json({
        success: false,
        message: 'User is already a project member.',
      });
    }

    project.members.push(user._id);
    await project.save();

    return res.status(200).json({
      success: true,
      message: 'Team member added successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Remove a member from a project
export const removeTeamMember = async (req, res) => {
  try {
    const { projectId, memberId } = req.params;

    const project = await Project.findOne({
      _id: projectId,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or you are not the owner.',
      });
    }

    if (memberId === project.owner.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Project owner cannot be removed.',
      });
    }

    const initialCount = project.members.length;

    project.members = project.members.filter(
      (member) => member.toString() !== memberId
    );

    if (project.members.length === initialCount) {
      return res.status(404).json({
        success: false,
        message: 'Team member not found.',
      });
    }

    await project.save();

    return res.status(200).json({
      success: true,
      message: 'Team member removed successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
