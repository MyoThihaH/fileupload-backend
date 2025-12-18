import { Response, NextFunction } from 'express';
import { verifyToken, isTokenInvalidated } from '../services/authService';
import { AuthenticatedRequest } from '../types';
import { sendError } from '../utils/helpers';

/**
 * JWT Authentication Middleware
 * Verifies the JWT token and attaches user info to request
 */
export const authenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Response | void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return sendError(res, 'No authorization header provided', 401);
    }

    // Check Bearer token format
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return sendError(res, 'Invalid authorization format. Use: Bearer <token>', 401);
    }

    const token = parts[1];

    // Check if token is invalidated (logged out)
    if (isTokenInvalidated(token)) {
      return sendError(res, 'Token has been invalidated', 401);
    }

    // Verify token
    const payload = verifyToken(token);
    if (!payload) {
      return sendError(res, 'Invalid or expired token', 401);
    }

    // Attach user info to request
    req.user = payload;

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return sendError(res, 'Authentication failed', 401);
  }
};

/**
 * Authentication middleware that accepts token from query parameter
 * Used for file viewing where <img src=""> can't send headers
 */
export const authenticateWithQuery = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Response | void => {
  try {
    // First try Authorization header
    let token = '';
    const authHeader = req.headers.authorization;

    if (authHeader) {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && parts[0] === 'Bearer') {
        token = parts[1];
      }
    }

    // If no header, try query parameter
    if (!token && req.query.token) {
      token = req.query.token as string;
    }

    if (!token) {
      return sendError(res, 'No token provided', 401);
    }

    if (isTokenInvalidated(token)) {
      return sendError(res, 'Token has been invalidated', 401);
    }

    const payload = verifyToken(token);
    if (!payload) {
      return sendError(res, 'Invalid or expired token', 401);
    }

    req.user = payload;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return sendError(res, 'Authentication failed', 401);
  }
};

/**
 * Optional authentication middleware
 * Allows both authenticated and unauthenticated requests
 */
export const optionalAuth = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader) {
      const parts = authHeader.split(' ');
      if (parts.length === 2 && parts[0] === 'Bearer') {
        const token = parts[1];
        if (!isTokenInvalidated(token)) {
          const payload = verifyToken(token);
          if (payload) {
            req.user = payload;
          }
        }
      }
    }

    next();
  } catch {
    // Continue without authentication
    next();
  }
};
