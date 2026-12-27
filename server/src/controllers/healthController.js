import { env } from '../config/env.js';

export const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'Sweety API is running smoothly.',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
};
