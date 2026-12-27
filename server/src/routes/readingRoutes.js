import { Router } from 'express';
import {
  addReading,
  editReading,
  getReading,
  listReadings,
  removeReading,
} from '../controllers/readingController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import {
  readingBodySchema,
  readingIdParamSchema,
  readingQuerySchema,
} from '../validators/readingValidator.js';

const router = Router();

// All reading routes require authentication
router.use(authenticate);

router.post('/', validate(readingBodySchema), addReading);
router.get('/', validate(readingQuerySchema, 'query'), listReadings);
router.get('/:id', validate(readingIdParamSchema, 'params'), getReading);
router.put(
  '/:id',
  validate(readingIdParamSchema, 'params'),
  validate(readingBodySchema),
  editReading
);
router.delete('/:id', validate(readingIdParamSchema, 'params'), removeReading);

export default router;
