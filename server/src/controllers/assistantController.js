import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateAssistantReply,
  getAssistantStatus,
} from '../services/assistantService.js';

export const checkAssistantStatus = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: getAssistantStatus(),
  });
});

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const result = await generateAssistantReply(req.user.id, req.body);

  res.status(200).json({
    success: true,
    data: result,
  });
});
