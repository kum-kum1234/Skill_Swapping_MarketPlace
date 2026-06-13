import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api';

export const assignmentService = {
  // Get all assignments for a course
  getCourseAssignments: async (courseId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/assignments/course/${courseId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get a single assignment
  getAssignmentById: async (assignmentId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/assignments/${assignmentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Create a new assignment (tutor only)
  createAssignment: async (assignmentData) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/assignments/`, assignmentData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Update an assignment (tutor only)
  updateAssignment: async (assignmentId, assignmentData) => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_BASE_URL}/assignments/${assignmentId}`, assignmentData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Delete an assignment (tutor only)
  deleteAssignment: async (assignmentId) => {
    const token = localStorage.getItem('token');
    const response = await axios.delete(`${API_BASE_URL}/assignments/${assignmentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Submit an assignment (learner)
  submitAssignment: async (assignmentId, submissionData) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/assignments/${assignmentId}/submit`, submissionData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get all submissions for an assignment (tutor only)
  getAssignmentSubmissions: async (assignmentId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/assignments/${assignmentId}/submissions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Grade a submission (tutor only)
  gradeSubmission: async (submissionId, gradeData) => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_BASE_URL}/assignments/submissions/${submissionId}/grade`, gradeData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get user's submissions for a course
  getUserSubmissions: async (courseId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/assignments/course/${courseId}/user/submissions`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};
