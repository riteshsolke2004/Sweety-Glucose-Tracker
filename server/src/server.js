import app from './app.js';
import { env } from './config/env.js';

if (!env.jwtSecret) {
  console.warn(
    'Warning: JWT_SECRET is not set in server/.env. Auth endpoints will fail until it is configured.'
  );
}

const server = app.listen(env.port, () => {
  console.log(
    `Sweety API server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
  );
  console.log(`Health check: http://localhost:${env.port}/api/health`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use.`);
  } else {
    console.error('Failed to start server:', error);
  }
  process.exit(1);
});
