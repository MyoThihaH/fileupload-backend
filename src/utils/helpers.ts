import { Response } from 'express';
import { readFileSync } from 'fs';
import { ApiResponse } from '../types';

/**
 * Magic bytes (file signatures) for allowed file types
 */
const MAGIC_BYTES: Record<string, { bytes: number[]; offset?: number }[]> = {
  'image/jpeg': [
    { bytes: [0xFF, 0xD8, 0xFF] }, // JPEG/JFIF
  ],
  'image/png': [
    { bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] }, // PNG
  ],
};

/**
 * Validate file by checking magic bytes (file signature)
 * Returns true if the file's actual content matches the expected MIME type
 */
export const validateMagicBytes = (filePath: string, expectedMimeType: string): boolean => {
  const signatures = MAGIC_BYTES[expectedMimeType.toLowerCase()];

  if (!signatures) {
    return false; // Unknown MIME type
  }

  try {
    // Read first 16 bytes (enough for all our signatures)
    const buffer = readFileSync(filePath, { flag: 'r' });
    const headerBytes = buffer.slice(0, 16);

    // Check if any signature matches
    return signatures.some(sig => {
      const offset = sig.offset || 0;
      return sig.bytes.every((byte, index) => headerBytes[offset + index] === byte);
    });
  } catch {
    return false;
  }
};

/**
 * Send a success response
 */
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = 200
): Response => {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };
  return res.status(statusCode).json(response);
};

/**
 * Send an error response
 */
export const sendError = (
  res: Response,
  message: string,
  statusCode = 400,
  error?: string
): Response => {
  const response: ApiResponse = {
    success: false,
    message,
    error,
  };
  return res.status(statusCode).json(response);
};

/**
 * Sanitize filename to prevent path traversal attacks
 */
export const sanitizeFilename = (filename: string): string => {
  // Remove path separators and null bytes
  return filename
    .replace(/[/\\]/g, '')
    .replace(/\0/g, '')
    .replace(/\.\./g, '')
    .trim();
};

/**
 * Generate a unique filename
 */
export const generateUniqueFilename = (originalName: string): string => {
  const timestamp = Date.now();
  const randomString = Math.random().toString(36).substring(2, 15);
  const extension = originalName.split('.').pop()?.toLowerCase() || '';
  return `${timestamp}-${randomString}.${extension}`;
};

/**
 * Validate file MIME type
 */
export const isValidMimeType = (mimeType: string, allowedTypes: string[]): boolean => {
  return allowedTypes.includes(mimeType.toLowerCase());
};

/**
 * Format file size for display
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
