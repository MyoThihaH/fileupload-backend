import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { User, JwtPayload, LoginResponse } from '../types';

// In-memory user store (replace with database in production)
const users: Map<string, User> = new Map();

// Store for invalidated tokens (for logout functionality)
const invalidatedTokens: Set<string> = new Set();

// Clean up expired tokens periodically (every hour)
setInterval(() => {
  invalidatedTokens.clear();
}, 3600000);

/**
 * Hash a password using bcrypt
 */
const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
};

/**
 * Compare password with hash
 */
const comparePassword = async (password: string, hash: string): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};

/**
 * Generate JWT token
 */
const generateToken = (payload: JwtPayload, expiresIn: string = config.jwt.expiresIn): string => {
  return jwt.sign(payload, config.jwt.secret, { expiresIn } as jwt.SignOptions);
};

/**
 * Verify JWT token
 */
export const verifyToken = (token: string): JwtPayload | null => {
  try {
    if (invalidatedTokens.has(token)) {
      return null;
    }
    return jwt.verify(token, config.jwt.secret) as JwtPayload;
  } catch {
    return null;
  }
};

/**
 * Register a new user
 */
export const registerUser = async (email: string, password: string): Promise<User> => {
  // Check if user already exists
  const existingUser = Array.from(users.values()).find(u => u.email === email);
  if (existingUser) {
    throw new Error('User already exists with this email');
  }

  // Validate password strength
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long');
  }

  const hashedPassword = await hashPassword(password);
  const user: User = {
    id: uuidv4(),
    email,
    password: hashedPassword,
    createdAt: new Date(),
  };

  users.set(user.id, user);
  return user;
};

/**
 * Login user and return tokens
 */
export const loginUser = async (email: string, password: string): Promise<LoginResponse> => {
  const user = Array.from(users.values()).find(u => u.email === email);

  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isValidPassword = await comparePassword(password, user.password);
  if (!isValidPassword) {
    throw new Error('Invalid email or password');
  }

  const payload: JwtPayload = {
    userId: user.id,
    email: user.email,
  };

  const token = generateToken(payload);
  const refreshToken = generateToken(payload, config.jwt.refreshExpiresIn);

  return {
    token,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
    },
  };
};

/**
 * Logout user by invalidating token
 */
export const logoutUser = (token: string): void => {
  invalidatedTokens.add(token);
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = (refreshToken: string): string | null => {
  const payload = verifyToken(refreshToken);
  if (!payload) {
    return null;
  }

  const user = users.get(payload.userId);
  if (!user) {
    return null;
  }

  const newPayload: JwtPayload = {
    userId: user.id,
    email: user.email,
  };

  return generateToken(newPayload);
};

/**
 * Get user by ID
 */
export const getUserById = (userId: string): Omit<User, 'password'> | null => {
  const user = users.get(userId);
  if (!user) {
    return null;
  }

  // Don't return password
  const { password: _, ...userWithoutPassword } = user;
  return userWithoutPassword;
};

/**
 * Check if token is invalidated
 */
export const isTokenInvalidated = (token: string): boolean => {
  return invalidatedTokens.has(token);
};

// Create a demo user for testing
(async () => {
  try {
    await registerUser('demo@example.com', 'password123');
    console.log('Demo user created: demo@example.com / password123');
  } catch {
    // User might already exist
  }
})();
