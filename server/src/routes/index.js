import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import readingRoutes from './readingRoutes.js';
import reportRoutes from './reportRoutes.js';
import assistantRoutes from './assistantRoutes.js';
import doctorRoutes from './doctorRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/readings', readingRoutes);
router.use('/reports', reportRoutes);
router.use('/assistant', assistantRoutes);
router.use('/doctor', doctorRoutes);

export default router;
