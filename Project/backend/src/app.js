import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import v1Routes from './routes/index.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Security & CORS middleware
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing middleware
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// API v1 routes
app.use('/api/v1', v1Routes);

// 404 and centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
