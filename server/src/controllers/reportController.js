import { asyncHandler } from '../utils/asyncHandler.js';
import {
  generateDailyReport,
  generateMonthToDateReport,
  generateMonthlyReport,
} from '../services/reportService.js';

export const getDailyReport = asyncHandler(async (req, res) => {
  const report = await generateDailyReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const getMonthToDateReport = asyncHandler(async (req, res) => {
  const report = await generateMonthToDateReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const getMonthlyReport = asyncHandler(async (req, res) => {
  const report = await generateMonthlyReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});
