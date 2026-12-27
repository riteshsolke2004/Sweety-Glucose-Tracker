import api from './api.js';

export const fetchDailyReport = async (date) => {
  const response = await api.get('/reports/daily', { params: { date } });
  return response.data;
};

export const fetchMonthToDateReport = async (date) => {
  const response = await api.get('/reports/month-to-date', { params: { date } });
  return response.data;
};

export const fetchMonthlyReport = async (date) => {
  const response = await api.get('/reports/monthly', { params: { date } });
  return response.data;
};

export const fetchReportByType = async (reportType, date) => {
  switch (reportType) {
    case 'month-to-date':
      return fetchMonthToDateReport(date);
    case 'monthly':
      return fetchMonthlyReport(date);
    case 'daily':
    default:
      return fetchDailyReport(date);
  }
};

export const fetchGlucoseTrends = async (type, date) => {
  const response = await api.get('/reports/trends', {
    params: { type, date },
  });
  return response.data;
};
