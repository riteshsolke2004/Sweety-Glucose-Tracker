import bcrypt from 'bcrypt';
import prisma from '../config/prisma.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { PUBLIC_USER_SELECT } from '../utils/constants.js';
import { signAuthToken, verifyAuthToken } from '../utils/jwt.js';
import { revokeToken } from '../utils/tokenBlacklist.js';

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const registerUser = async ({ name, email, password, role = 'PATIENT' }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new AppError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

  let user;
  try {
    user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role,
      },
      select: PUBLIC_USER_SELECT,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(409, 'An account with this email already exists.');
    }
    throw error;
  }

  const { token } = signAuthToken(user.id);

  return { user, token };
};

export const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      ...PUBLIC_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!user) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const { token } = signAuthToken(user.id);

  return { user: sanitizeUser(user), token };
};

export const logoutUser = (token) => {
  if (!token) {
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    revokeToken(payload.jti, payload.exp);
  } catch {
    // Logout stays idempotent even if the cookie is expired, tampered, or already revoked.
  }
};
