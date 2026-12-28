import api from './api.js';

export const fetchAssignedPatients = async () => {
  const response = await api.get('/doctor/patients');
  return response.data;
};

export const assignPatientByEmail = async (patientEmail) => {
  const response = await api.post('/doctor/patients/assign', { patientEmail });
  return response.data;
};

export const unassignPatient = async (patientId) => {
  const response = await api.delete(`/doctor/patients/${patientId}`);
  return response.data;
};

export const fetchPatientReportByType = async (patientId, reportType, date) => {
  const endpoint =
    reportType === 'month-to-date'
      ? 'month-to-date'
      : reportType === 'monthly'
        ? 'monthly'
        : 'daily';

  const response = await api.get(
    `/doctor/patients/${patientId}/reports/${endpoint}`,
    { params: { date } }
  );
  return response.data;
};

export const fetchPatientTrends = async (patientId, type, date) => {
  const response = await api.get(`/doctor/patients/${patientId}/reports/trends`, {
    params: { type, date },
  });
  return response.data;
};
