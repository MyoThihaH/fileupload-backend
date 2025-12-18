import { Request } from 'express';

// User interface
export interface User {
  id: string;
  email: string;
  password: string;
  createdAt: Date;
}

// File metadata interface
export interface FileMetadata {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  size: number;
  userId: string;
  uploadedAt: Date;
  path: string;
}

// JWT Payload interface
export interface JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

// Extended Request with user information
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
  file?: Express.Multer.File;
}

// API Response interfaces
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
  };
}

export interface FileUploadResponse {
  file: FileMetadata;
}

export interface FileListResponse {
  files: FileMetadata[];
  total: number;
}
