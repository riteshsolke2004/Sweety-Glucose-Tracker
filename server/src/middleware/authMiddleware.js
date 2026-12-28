import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PUBLIC_USER_SELECT } from '../utils/constants.js';
import { verifyAuthToken } from '../utils/jwt.js';

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.[env.jwtCookieName];

  if (!token) {
    throw new AppError(401, 'Authentication required. Please log in.');
  }

  const payload = verifyAuthToken(token);

  if (!payload?.sub) {
    throw new AppError(401, 'Invalid authentication token.');
  }

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: PUBLIC_USER_SELECT,
  });

  if (!user) {
    throw new AppError(401, 'User account no longer exists.');
  }

  req.user = user;
  req.authToken = {
    jti: payload.jti,
    exp: payload.exp,
  };

  next();
});

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required. Please log in.'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(403, 'You do not have permission to access this resource.')
    );
  }

  return next();
};
