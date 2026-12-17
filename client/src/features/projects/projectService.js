
import api from '../../services/api';

// Create a project
export const createProject = async (projectData) => {
  const response = await api.post('/projects', projectData);
  return response.data;
};

// Get all projects
export const getProjects = async () => {
  const response = await api.get('/projects');
  return response.data;
};
