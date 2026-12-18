import api from '../../services/api';

// Get all tasks for a project
export const getTasks = async (projectId) => {
  const response = await api.get(`/tasks/${projectId}`);
  return response.data;
};

// Create a task
export const createTask = async (projectId, taskData) => {
  const response = await api.post(
    `/tasks/${projectId}`,
    taskData
  );
  return response.data;
};

// Update a task
export const updateTask = async (projectId, taskId, taskData) => {
  const response = await api.put(
    `/tasks/${projectId}/${taskId}`,
    taskData
  );
  return response.data;
};

// Delete a task
export const deleteTask = async (projectId, taskId) => {
  const response = await api.delete(
    `/tasks/${projectId}/${taskId}`
  );
  return response.data;
};