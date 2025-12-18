import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { config, validateConfig } from './config';
import { swaggerSpec } from './config/swagger';
import routes from './routes';
import {
  helmetConfig,
  generalRateLimiter,
  additionalSecurityHeaders,
  sanitizeRequest,
  logSuspiciousActivity,
} from './middleware/securityMiddleware';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware';

// Validate configuration
validateConfig();

// Initialize Express app
const app = express();

// Trust proxy (for rate limiting behind reverse proxy)
app.set('trust proxy', 1);

// Swagger documentation (before helmet to avoid CSP blocking)
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
}));

// Swagger JSON endpoint
app.get('/api-docs.json', (_req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Security middleware
app.use(helmetConfig);
app.use(additionalSecurityHeaders);

// CORS configuration
app.use(cors({
  origin: config.cors.origin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'],
  maxAge: 86400,
}));

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Request sanitization and security logging
app.use(sanitizeRequest);
app.use(logSuspiciousActivity);

// Rate limiting
app.use(generalRateLimiter);

// API routes
app.use('/api', routes);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

// Start server
app.listen(config.port, () => {
  console.log('========================================');
  console.log(`Server running on port ${config.port}`);
  console.log(`Environment: ${config.nodeEnv}`);
  console.log(`API URL: http://localhost:${config.port}/api`);
  console.log(`Swagger UI: http://localhost:${config.port}/api-docs`);
  console.log('========================================');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: Error) => {
  console.error('Unhandled Rejection:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

export default app;
