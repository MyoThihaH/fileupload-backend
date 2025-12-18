# File Upload Backend

A secure Express.js TypeScript backend for file upload application with JWT authentication.

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Best Practices Referenced](#best-practices-referenced)
- [Security Measures (OWASP)](#security-measures-owasp)
- [High Latency Recommendations](#high-latency-recommendations)
- [Project Structure](#project-structure)
- [Anti-Patterns to Avoid](#anti-patterns-to-avoid)

## Features

- JWT-based authentication (login/logout/refresh)
- File upload with validation (JPEG/PNG only, configurable size limit)
- OWASP security best practices
- Rate limiting
- Input validation and sanitization

## Prerequisites

- Node.js >= 16.x
- npm >= 8.x

## Installation

```bash
cd backend
npm install
cp .env.example .env
```

## Running the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

The server will start on `http://localhost:3001` by default.

### Demo Credentials

For testing purposes, a demo user is automatically created:

- Email: `demo@example.com`
- Password: `password123`

## API Documentation

Swagger UI

```
http://localhost:3001/api-docs
```

## Best Practices Referenced

### 1. Code Structure & Organization

- **Layered Architecture**: Separation of concerns with controllers, services, middleware, and routes
- **Single Responsibility Principle**: Each module has one clear purpose

### 2. TypeScript Best Practices

- **Strict Type Checking**: Enabled in tsconfig.json
- **Interface-First Design**: All data structures defined as interfaces
- **No `any` Types**: Explicit typing throughout the codebase

### 3. Express.js Best Practices

- **Async Error Handling**: Wrapper function to catch async errors
- **Middleware Composition**: Reusable middleware for common tasks
- **Route Grouping**: Logical grouping of routes by resource

### 4. Security Best Practices

- **Environment Variables**: Sensitive data stored in .env
- **Input Validation**: Using express-validator
- **Output Encoding**: Preventing XSS through proper encoding

### 5. API Design

- **RESTful Conventions**: Standard HTTP methods and status codes
- **Consistent Response Format**: Unified success/error response structure

## Security Measures (OWASP)

This application implements protection against OWASP Top 10 vulnerabilities:

### 1. Broken Access Control (A01:2021)

- JWT-based authentication
- Token invalidation on logout
- User-specific file access control
- Rate limiting on all endpoints

### 2. Cryptographic Failures (A02:2021)

- Passwords hashed with bcrypt (12 rounds)
- JWT secrets stored in environment variables
- HTTPS enforcement via HSTS headers

### 3. Injection (A03:2021)

- Input validation using express-validator
- Filename sanitization to prevent path traversal

### 4. Security Misconfiguration (A05:2021)

- Helmet.js for security headers
- CORS properly configured
- X-Powered-By header removed

### 5. Authentication Failures (A07:2021)

- Strong password requirements
- Brute force protection via rate limiting
- Token expiration

### 6. Software and Data Integrity (A08:2021)

- File type validation (MIME type + extension + magic byte)
- File size limits
- Suspicious file detection

## High Latency Recommendations

### Strategies for Handling High Latency

1. **Chunked Uploads**

   - Implement resumable uploads for large files
   - Split files into smaller chunks
   - Allow retry of individual chunks

2. **Client-Side Optimizations**

   - Image compression before upload
   - Preview generation on client
   - Progressive loading UI

3. **Real-Time Progress**

   - Use axios `onUploadProgress` for instant progress updates
   - Prevents user uncertainty during slow uploads

4. **Connection Handling**

   - Implement exponential backoff for retries
   - Queue uploads when offline
   - Resume uploads on reconnection

5. **User Experience**
   - Show estimated time remaining
   - Allow background uploads
   - Provide cancel/pause functionality
   - Optimistic UI updates

## Anti-Patterns to Avoid

### 1. Security Anti-Patterns

- Storing passwords in plain text
- Using weak JWT secrets
- Not validating file types and magic bytes
- Trusting client-side validation alone
- Exposing stack traces in production

### 2. Code Organization Anti-Patterns

- Mixing business logic with controllers
- Hardcoding configuration values
- Not handling async errors properly

### 3. File Upload Anti-Patterns

- Allowing all file types
- Using original filenames (path traversal risk)
- No file size limits
- Storing files in public directories
- Not checking MIME types and magic bytes

### 4. Authentication Anti-Patterns

- Not invalidating tokens on logout
- Long-lived access tokens without refresh
- Not rate limiting auth endpoints
- Revealing user existence in error messages

## Environment Variables

| Variable       | Description             | Default               |
| -------------- | ----------------------- | --------------------- |
| PORT           | Server port             | 3001                  |
| NODE_ENV       | Environment             | development           |
| JWT_SECRET     | JWT signing secret      | (required in prod)    |
| JWT_EXPIRES_IN | Token expiration        | 1h                    |
| CORS_ORIGIN    | Allowed CORS origin     | http://localhost:3000 |
| MAX_FILE_SIZE  | Max upload size (bytes) | 2097152               |
