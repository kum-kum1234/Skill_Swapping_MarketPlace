import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api';

export const certificateService = {
  // Get all certificates for a user
  getUserCertificates: async () => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/certificates/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Get a single certificate by ID
  getCertificateById: async (certificateId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/certificates/${certificateId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Generate a certificate for course completion
  generateCourseCertificate: async (courseId) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/certificates/course/${courseId}`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Generate a certificate for skill swap completion
  generateSwapCertificate: async (requestId) => {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${API_BASE_URL}/certificates/swap/${requestId}`, {}, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  // Download certificate as PDF
  downloadCertificate: async (certificateId) => {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${API_BASE_URL}/certificates/${certificateId}/download`, {
      headers: { Authorization: `Bearer ${token}` },
      responseType: 'blob',
    });
    
    // Create download link
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `certificate-${certificateId}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    
    return response.data;
  },

  // Delete a certificate
  deleteCertificate: async (certificateId) => {
    const token = localStorage.getItem('token');
    const response = await axios.delete(`${API_BASE_URL}/certificates/${certificateId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },
};
