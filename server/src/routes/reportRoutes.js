import { Router } from 'express';
import {
  getDailyReport,
  getMonthToDateReport,
  getMonthlyReport,
  getTrends,
} from '../controllers/reportController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  reportQuerySchema,
  trendsQuerySchema,
} from '../validators/reportValidator.js';

const router = Router();

// All report routes require authentication
router.use(authenticate);

router.get('/daily', validate(reportQuerySchema, 'query'), getDailyReport);
router.get(
  '/month-to-date',
  validate(reportQuerySchema, 'query'),
  getMonthToDateReport
);
router.get('/monthly', validate(reportQuerySchema, 'query'), getMonthlyReport);
router.get('/trends', validate(trendsQuerySchema, 'query'), getTrends);

export default router;
