import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';
import { isTokenRevoked } from './tokenBlacklist.js';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET || env.jwtSecret;
  if (!secret) {
    throw new AppError(500, 'Server authentication secret is not configured.');
  }
  return secret;
};

const parseDurationToMs = (duration) => {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration * 1000;
  }

  if (typeof duration !== 'string') {
    return 7 * 24 * 60 * 60 * 1000;
  }

  const match = duration.trim().match(/^(\d+)\s*([smhd])$/i);
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000;
  }

  const amount = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };

  return amount * multipliers[unit];
};

export const signAuthToken = (userId) => {
  const jti = crypto.randomUUID();
  const expiresIn = process.env.JWT_EXPIRES_IN || env.jwtExpiresIn;

  const token = jwt.sign({ sub: userId }, getJwtSecret(), {
    expiresIn,
    jwtid: jti,
  });

  return { token, jti };
};

export const verifyAuthToken = (token) => {
  try {
    const payload = jwt.verify(token, getJwtSecret());

    if (isTokenRevoked(payload.jti)) {
      throw new AppError(401, 'Session has been invalidated. Please log in again.');
    }

    return payload;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    if (error.name === 'TokenExpiredError') {
      throw new AppError(401, 'Authentication token has expired. Please log in again.');
    }
    throw new AppError(401, 'Invalid authentication token.');
  }
};

export const getAuthCookieOptions = () => {
  const expiresIn = process.env.JWT_EXPIRES_IN || env.jwtExpiresIn;

  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/',
    maxAge: parseDurationToMs(expiresIn),
  };
};

export const getClearAuthCookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  path: '/',
});
