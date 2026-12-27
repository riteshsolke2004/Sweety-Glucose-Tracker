import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../utils/jwt.js';
import { loginUser, logoutUser, registerUser } from '../services/authService.js';

export const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);

  res.cookie(env.jwtCookieName, token, getAuthCookieOptions());

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);

  res.cookie(env.jwtCookieName, token, getAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: { user },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[env.jwtCookieName];

  logoutUser(token);
  res.clearCookie(env.jwtCookieName, getClearAuthCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Logout successful.',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
