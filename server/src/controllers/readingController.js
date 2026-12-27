import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createReading,
  deleteReading,
  getReadingById,
  getReadings,
  updateReading,
} from '../services/readingService.js';

export const addReading = asyncHandler(async (req, res) => {
  const reading = await createReading(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: 'Reading added successfully.',
    data: { reading },
  });
});

export const listReadings = asyncHandler(async (req, res) => {
  const readings = await getReadings(req.user.id, req.query);

  res.status(200).json({
    success: true,
    data: { readings },
  });
});

export const getReading = asyncHandler(async (req, res) => {
  const reading = await getReadingById(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    data: { reading },
  });
});

export const editReading = asyncHandler(async (req, res) => {
  const reading = await updateReading(req.user.id, req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: 'Reading updated successfully.',
    data: { reading },
  });
});

export const removeReading = asyncHandler(async (req, res) => {
  await deleteReading(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Reading deleted successfully.',
  });
});
