import { Router } from 'express';
import {
  assignPatient,
  getAssignedPatients,
  getPatientDailyReport,
  getPatientMonthToDateReport,
  getPatientMonthlyReport,
  getPatientTrends,
  removePatientAssignment,
} from '../controllers/doctorController.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  assignPatientSchema,
  patientIdParamSchema,
} from '../validators/doctorValidator.js';
import {
  reportQuerySchema,
  trendsQuerySchema,
} from '../validators/reportValidator.js';

const router = Router();

// All doctor routes require an authenticated DOCTOR account
router.use(authenticate, requireRole('DOCTOR'));

router.get('/patients', getAssignedPatients);
router.post('/patients/assign', validate(assignPatientSchema), assignPatient);
router.delete(
  '/patients/:patientId',
  validate(patientIdParamSchema, 'params'),
  removePatientAssignment
);

router.get(
  '/patients/:patientId/reports/daily',
  validate(patientIdParamSchema, 'params'),
  validate(reportQuerySchema, 'query'),
  getPatientDailyReport
);
router.get(
  '/patients/:patientId/reports/month-to-date',
  validate(patientIdParamSchema, 'params'),
  validate(reportQuerySchema, 'query'),
  getPatientMonthToDateReport
);
router.get(
  '/patients/:patientId/reports/monthly',
  validate(patientIdParamSchema, 'params'),
  validate(reportQuerySchema, 'query'),
  getPatientMonthlyReport
);
router.get(
  '/patients/:patientId/reports/trends',
  validate(patientIdParamSchema, 'params'),
  validate(trendsQuerySchema, 'query'),
  getPatientTrends
);

export default router;
