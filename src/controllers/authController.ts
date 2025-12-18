import { Request, Response } from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  refreshAccessToken,
  getUserById,
} from '../services/authService';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError } from '../utils/helpers';

/**
 * Register a new user
 * POST /api/auth/register
 */
export const register = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { email, password } = req.body;

    const user = await registerUser(email, password);

    return sendSuccess(
      res,
      { id: user.id, email: user.email },
      'User registered successfully',
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Registration failed';
    return sendError(res, message, 400);
  }
};

/**
 * Login user
 * POST /api/auth/login
 */
export const login = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { email, password } = req.body;

    const result = await loginUser(email, password);

    return sendSuccess(res, result, 'Login successful');
  } catch (error) {
    // Generic message to prevent user enumeration
    return sendError(res, 'Invalid email or password', 401);
  }
};

/**
 * Logout user
 * POST /api/auth/logout
 */
export const logout = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response> => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader) {
      const token = authHeader.split(' ')[1];
      logoutUser(token);
    }

    return sendSuccess(res, null, 'Logged out successfully');
  } catch (error) {
    return sendError(res, 'Logout failed', 500);
  }
};

/**
 * Refresh access token
 * POST /api/auth/refresh
 */
export const refresh = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { refreshToken } = req.body;

    const newToken = refreshAccessToken(refreshToken);

    if (!newToken) {
      return sendError(res, 'Invalid or expired refresh token', 401);
    }

    return sendSuccess(res, { token: newToken }, 'Token refreshed successfully');
  } catch (error) {
    return sendError(res, 'Token refresh failed', 401);
  }
};

/**
 * Get current user profile
 * GET /api/auth/me
 */
export const getProfile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    const user = getUserById(req.user.userId);

    if (!user) {
      return sendError(res, 'User not found', 404);
    }

    return sendSuccess(res, user, 'Profile retrieved successfully');
  } catch (error) {
    return sendError(res, 'Failed to retrieve profile', 500);
  }
};
