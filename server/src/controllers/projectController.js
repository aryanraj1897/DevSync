
import Project from '../models/Project.js';

// CREATE PROJECT
export const createProject = async (req, res) => {
  try {
    const { name, description, dueDate } = req.body;

    if (!name || name.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Project name must contain at least 3 characters.',
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description,
      dueDate: dueDate || null,
      owner: req.user._id,
      members: [req.user._id],
    });

    return res.status(201).json({
      success: true,
      message: 'Project created successfully.',
      project,
    });
  } catch (error) {
    console.error('Create project error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while creating project.',
    });
  }
};

// GET ALL USER PROJECTS
export const getProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      members: req.user._id,
    })
      .populate('owner', 'name email')
      .populate('members', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error('Get projects error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while fetching projects.',
    });
  }
};

// UPDATE PROJECT
export const updateProject = async (req, res) => {
  try {
    const { name, description, dueDate, status } = req.body;

    const project = await Project.findOne({
      _id: req.params.id,
      members: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found.',
      });
    }

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 3) {
        return res.status(400).json({
          success: false,
          message: 'Project name must contain at least 3 characters.',
        });
      }
      project.name = name.trim();
    }

    if (description !== undefined) {
      project.description = description;
    }

    if (dueDate !== undefined) {
      project.dueDate = dueDate || null;
    }

    if (status !== undefined) {
      if (!['active', 'completed', 'archived'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid project status.',
        });
      }
      project.status = status;
    }

    await project.save();

    return res.status(200).json({
      success: true,
      message: 'Project updated successfully.',
      project,
    });
  } catch (error) {
    console.error('Update project error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error while updating project.',
    });
  }
};


// DELETE PROJECT
export const deleteProject = async (req, res) => {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found or you are not the owner.',
      });
    }

    await Project.findByIdAndDelete(project._id);

    return res.status(200).json({
      success: true,
      message: 'Project deleted successfully.',
    });
  } catch (error) {
    console.error('Delete project error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error while deleting project.',
    });
  }
};
