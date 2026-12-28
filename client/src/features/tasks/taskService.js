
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

// Add a comment to a task
export const addTaskComment = async (
  projectId,
  taskId,
  commentText
) => {
  const response = await api.post(
    `/tasks/${projectId}/${taskId}/comments`,
    {
      text: commentText,
    }
  );

  return response.data;
};

// Delete a comment
export const deleteTaskComment = async (
  projectId,
  taskId,
  commentId
) => {
  const response = await api.delete(
    `/tasks/${projectId}/${taskId}/comments/${commentId}`
  );

  return response.data;
};
