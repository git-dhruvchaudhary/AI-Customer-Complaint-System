import api from './api';

/**
 * Field names here are sent as-is: the backend's ComplaintCreate/Update
 * schemas use the exact same keys as the Redux `formValues` object
 * (see IntakeForm.jsx), so no mapping layer is needed.
 */

export const fetchComplaints = async () => {
  const response = await api.get('/complaints');
  return response.data;
};

export const fetchComplaintById = async (id) => {
  const response = await api.get(`/complaints/${id}`);
  return response.data;
};

export const createComplaint = async (formValues) => {
  const response = await api.post('/complaints', formValues);
  return response.data;
};

export const updateComplaint = async (id, changes) => {
  const response = await api.put(`/complaints/${id}`, changes);
  return response.data;
};
