import api from './api.js';

export const fetchAssistantStatus = async () => {
  const response = await api.get('/assistant/status');
  return response.data;
};

export const sendAssistantMessage = async ({
  messages,
  includeContext = true,
}) => {
  const response = await api.post('/assistant/chat', {
    messages,
    includeContext,
  });
  return response.data;
};
