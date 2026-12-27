import { Router } from 'express';
import {
  chatWithAssistant,
  checkAssistantStatus,
} from '../controllers/assistantController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { assistantChatSchema } from '../validators/assistantValidator.js';

const router = Router();

// Assistant endpoints require authentication
router.use(authenticate);

router.get('/status', checkAssistantStatus);
router.post('/chat', validate(assistantChatSchema), chatWithAssistant);

export default router;
