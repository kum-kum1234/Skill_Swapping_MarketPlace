import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api';

export const quizService = {
  // Get all quizzes for a course
  getCourseQuizzes: async (courseId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/quizzes/course/${courseId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get a single quiz
  getQuizById: async (quizId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/quizzes/${quizId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Create a new quiz (tutor only)
  createQuiz: async (quizData) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/quizzes/`, quizData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Update a quiz (tutor only)
  updateQuiz: async (quizId, quizData) => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_BASE_URL}/quizzes/${quizId}`, quizData, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Delete a quiz (tutor only)
  deleteQuiz: async (quizId) => {
    const token = localStorage.getItem('token');
    const response = await axios.delete(`${API_BASE_URL}/quizzes/${quizId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Start a quiz attempt (learner)
  startQuizAttempt: async (quizId) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/quizzes/${quizId}/attempts`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Submit a quiz attempt (learner)
  submitQuizAttempt: async (attemptId, answers, timeTaken) => {
    const token = localStorage.getItem('token');
    const response = await axios.put(`${API_BASE_URL}/quizzes/attempts/${attemptId}/submit`, { answers, timeTaken }, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get quiz attempts for a user
  getUserQuizAttempts: async (quizId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/quizzes/${quizId}/attempts`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get all attempts for a quiz (tutor only)
  getQuizAllAttempts: async (quizId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/quizzes/${quizId}/attempts/all`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};
