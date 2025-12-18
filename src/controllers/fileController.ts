import { Response } from 'express';
import path from 'path';
import { unlinkSync } from 'fs';
import {
  saveFileMetadata,
  getFilesByUserId,
  getFileById,
  deleteFile,
  fileExists,
} from '../services/fileService';
import { AuthenticatedRequest } from '../types';
import { sendSuccess, sendError, formatFileSize, validateMagicBytes } from '../utils/helpers';

/**
 * Upload a file
 * POST /api/files/upload
 */
export const uploadFile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    if (!req.file) {
      return sendError(res, 'No file provided', 400);
    }

    // Validate magic bytes (file signature)
    if (!validateMagicBytes(req.file.path, req.file.mimetype)) {
      // Delete the uploaded file since it failed validation
      try {
        unlinkSync(req.file.path);
      } catch {
        // Ignore deletion errors
      }
      return sendError(res, 'Invalid file content. File signature does not match the declared type.', 400);
    }

    // Save file metadata
    const metadata = saveFileMetadata(req.file, req.user.userId);

    return sendSuccess(
      res,
      {
        file: {
          id: metadata.id,
          originalName: metadata.originalName,
          size: metadata.size,
          sizeFormatted: formatFileSize(metadata.size),
          mimeType: metadata.mimeType,
          uploadedAt: metadata.uploadedAt,
        },
      },
      'File uploaded successfully',
      201
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'File upload failed';
    return sendError(res, message, 500);
  }
};

/**
 * Get user's uploaded files
 * GET /api/files
 */
export const getFiles = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    const files = getFilesByUserId(req.user.userId);

    const formattedFiles = files.map(file => ({
      id: file.id,
      originalName: file.originalName,
      size: file.size,
      sizeFormatted: formatFileSize(file.size),
      mimeType: file.mimeType,
      uploadedAt: file.uploadedAt,
    }));

    return sendSuccess(res, {
      files: formattedFiles,
    }, 'Files retrieved successfully');
  } catch (error) {
    return sendError(res, 'Failed to retrieve files', 500);
  }
};

/**
 * Download a file
 * GET /api/files/:id/download
 */
export const downloadFile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response | void> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    const { id } = req.params;
    const file = getFileById(id);

    if (!file) {
      return sendError(res, 'File not found', 404);
    }

    if (file.userId !== req.user.userId) {
      return sendError(res, 'Access denied', 403);
    }

    if (!fileExists(file.path)) {
      return sendError(res, 'File not found on server', 404);
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
    res.setHeader('Content-Length', file.size.toString());
    res.sendFile(path.resolve(file.path));
  } catch (error) {
    return sendError(res, 'Failed to download file', 500);
  }
};

/**
 * Serve file for viewing (inline)
 * GET /api/files/:id/view
 */
export const viewFile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response | void> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    const { id } = req.params;
    const file = getFileById(id);

    if (!file) {
      return sendError(res, 'File not found', 404);
    }

    if (file.userId !== req.user.userId) {
      return sendError(res, 'Access denied', 403);
    }

    if (!fileExists(file.path)) {
      return sendError(res, 'File not found on server', 404);
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${file.originalName}"`);
    res.sendFile(path.resolve(file.path));
  } catch (error) {
    return sendError(res, 'Failed to view file', 500);
  }
};

/**
 * Delete a file
 * DELETE /api/files/:id
 */
export const removeFile = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<Response> => {
  try {
    if (!req.user) {
      return sendError(res, 'User not authenticated', 401);
    }

    const { id } = req.params;
    const deleted = deleteFile(id, req.user.userId);

    if (!deleted) {
      return sendError(res, 'File not found or access denied', 404);
    }

    return sendSuccess(res, null, 'File deleted successfully');
  } catch (error) {
    return sendError(res, 'Failed to delete file', 500);
  }
};
