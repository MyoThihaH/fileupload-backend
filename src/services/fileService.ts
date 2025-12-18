import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config';
import { FileMetadata } from '../types';
import { generateUniqueFilename, sanitizeFilename } from '../utils/helpers';

// In-memory file metadata store (replace with database in production)
const fileStore: Map<string, FileMetadata> = new Map();

/**
 * Ensure upload directory exists
 */
export const ensureUploadDir = (): void => {
  if (!fs.existsSync(config.upload.uploadDir)) {
    fs.mkdirSync(config.upload.uploadDir, { recursive: true });
  }
};

/**
 * Save file metadata
 */
export const saveFileMetadata = (
  file: Express.Multer.File,
  userId: string
): FileMetadata => {
  const fileId = uuidv4();
  const sanitizedName = sanitizeFilename(file.originalname);
  const uniqueFileName = generateUniqueFilename(sanitizedName);

  const metadata: FileMetadata = {
    id: fileId,
    originalName: sanitizedName,
    fileName: uniqueFileName,
    mimeType: file.mimetype,
    size: file.size,
    userId,
    uploadedAt: new Date(),
    path: path.join(config.upload.uploadDir, file.filename),
  };

  fileStore.set(fileId, metadata);
  return metadata;
};

/**
 * Get files by user ID
 */
export const getFilesByUserId = (userId: string): FileMetadata[] => {
  return Array.from(fileStore.values())
    .filter(file => file.userId === userId)
    .sort((a, b) => b.uploadedAt.getTime() - a.uploadedAt.getTime());
};

/**
 * Get file by ID
 */
export const getFileById = (fileId: string): FileMetadata | null => {
  return fileStore.get(fileId) || null;
};

/**
 * Delete file by ID
 */
export const deleteFile = (fileId: string, userId: string): boolean => {
  const file = fileStore.get(fileId);

  if (!file || file.userId !== userId) {
    return false;
  }

  // Delete physical file
  if (fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }

  // Delete metadata
  fileStore.delete(fileId);
  return true;
};

/**
 * Validate file type
 */
export const isValidFileType = (mimetype: string): boolean => {
  return config.upload.allowedMimeTypes.includes(mimetype.toLowerCase());
};

/**
 * Validate file size
 */
export const isValidFileSize = (size: number): boolean => {
  return size <= config.upload.maxFileSize;
};

/**
 * Get file statistics for a user
 */
export const getUserFileStats = (userId: string): { totalFiles: number; totalSize: number } => {
  const userFiles = getFilesByUserId(userId);
  const totalSize = userFiles.reduce((sum, file) => sum + file.size, 0);

  return {
    totalFiles: userFiles.length,
    totalSize,
  };
};

/**
 * Check if file exists
 */
export const fileExists = (filePath: string): boolean => {
  return fs.existsSync(filePath);
};

// Initialize upload directory
ensureUploadDir();
