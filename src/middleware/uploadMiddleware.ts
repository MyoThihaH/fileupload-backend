import multer, { FileFilterCallback } from "multer";
import path from "path";
import { Request } from "express";
import { v4 as uuidv4 } from "uuid";
import { config } from "../config";
import { ensureUploadDir } from "../services/fileService";

// Ensure upload directory exists
ensureUploadDir();

/**
 * Configure multer storage
 */
const storage = multer.diskStorage({
  destination: (
    _req: Request,
    _file: Express.Multer.File,
    cb: (error: Error | null, destination: string) => void
  ) => {
    cb(null, config.upload.uploadDir);
  },
  filename: (
    _req: Request,
    file: Express.Multer.File,
    cb: (error: Error | null, filename: string) => void
  ) => {
    // Generate unique filename to prevent overwrites and path traversal
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname).toLowerCase();
    const safeName = `${uniqueId}${ext}`;
    cb(null, safeName);
  },
});

/**
 * File filter to validate file type
 * Only allows JPEG and PNG images
 */
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback
): void => {
  // Check MIME type
  if (!config.upload.allowedMimeTypes.includes(file.mimetype.toLowerCase())) {
    cb(
      new Error(
        `Invalid file type. Only ${config.upload.allowedMimeTypes.join(
          ", "
        )} are allowed.`
      )
    );
    return;
  }

  // Check file extension
  const ext = path.extname(file.originalname).toLowerCase();
  if (!config.upload.allowedExtensions.includes(ext)) {
    cb(
      new Error(
        `Invalid file extension. Only ${config.upload.allowedExtensions.join(
          ", "
        )} are allowed.`
      )
    );
    return;
  }

  // Additional security: Check for double extensions (e.g., file.php.jpg)
  const fileName = file.originalname.toLowerCase();
  const suspiciousExtensions = [
    ".php",
    ".exe",
    ".sh",
    ".bat",
    ".cmd",
    ".js",
    ".html",
    ".htm",
  ];
  const hasSuspiciousExtension = suspiciousExtensions.some(
    (ext) => fileName.includes(ext) && !fileName.endsWith(ext)
  );

  if (hasSuspiciousExtension) {
    cb(new Error("Suspicious file name detected"));
    return;
  }

  cb(null, true);
};

/**
 * Multer upload configuration
 */
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.upload.maxFileSize, // 2MB limit
    files: 1, // Single file upload
    fields: 10, // Limit number of non-file fields
    fieldNameSize: 100, // Limit field name size
    fieldSize: 1024, // Limit field value size (1KB)
  },
});

/**
 * Error messages for multer errors
 */
export const getMulterErrorMessage = (error: multer.MulterError): string => {
  switch (error.code) {
    case "LIMIT_FILE_SIZE":
      return `File too large. Maximum size is ${
        config.upload.maxFileSize / (1024 * 1024)
      }MB`;
    case "LIMIT_FILE_COUNT":
      return "Too many files. Only one file allowed per upload";
    case "LIMIT_UNEXPECTED_FILE":
      return "Unexpected field name for file upload";
    case "LIMIT_PART_COUNT":
      return "Too many parts in the request";
    case "LIMIT_FIELD_KEY":
      return "Field name too long";
    case "LIMIT_FIELD_VALUE":
      return "Field value too long";
    case "LIMIT_FIELD_COUNT":
      return "Too many fields in the request";
    default:
      return "File upload error";
  }
};
