
import api from '../../services/api';

// Get all team members
export const getTeamMembers = async (projectId) => {
  const response = await api.get(`/team/${projectId}`);
  return response.data;
};

// Add a team member
export const addTeamMember = async (projectId, email) => {
  const response = await api.post(`/team/${projectId}`, {
    email,
  });
  return response.data;
};

// Remove a team member
export const removeTeamMember = async (projectId, memberId) => {
  const response = await api.delete(
    `/team/${projectId}/${memberId}`
  );
  return response.data;
};
