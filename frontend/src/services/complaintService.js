import api from './api';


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
