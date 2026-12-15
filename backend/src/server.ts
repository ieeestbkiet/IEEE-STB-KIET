import dotenv from 'dotenv';
dotenv.config();

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import mongoose from 'mongoose';

import { connectDB, getDbStatus } from './config/db';
import { initFirebase } from './config/firebase';
import { initCloudinary } from './config/cloudinary';

// Route imports
import authRoutes from './routes/auth.routes';
import rolesRoutes from './routes/roles.routes';
import contentRoutes from './routes/content.routes';
import sectionsRoutes from './routes/sections.routes';
import dignitariesRoutes from './routes/dignitaries.routes';
import membersRoutes from './routes/members.routes';
import eventsRoutes from './routes/events.routes';
import expertTalksRoutes from './routes/expertTalks.routes';
import activitiesRoutes from './routes/activities.routes';
import researchRoutes from './routes/research.routes';
import publicationsRoutes from './routes/publications.routes';
import socialRoutes from './routes/social.routes';
import sponsorsRoutes from './routes/sponsors.routes';
import recruitmentRoutes from './routes/recruitment.routes';
import certificatesRoutes from './routes/certificates.routes';
import devCornerRoutes from './routes/devCorner.routes';
import auditRoutes from './routes/audit.routes';
import connectTeamRoutes from './routes/connectTeam.routes';
import formsRoutes from './routes/forms.routes';
import uploadRoutes from './routes/upload.routes';

const app = express();
const PORT = process.env.PORT || 5000;
app.set('trust proxy', 1);

// Initialize services
connectDB();
initFirebase();
initCloudinary();

// Middleware
const splitOrigins = (raw?: string): string[] =>
  String(raw || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  ...splitOrigins(process.env.FRONTEND_URL),
  ...splitOrigins(process.env.ADMIN_URL),
];

const isAllowedCorsOrigin = (origin: string): boolean => {
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized) || allowedOrigins.includes('*')) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)) return true;
  if (/^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) return true;
  return false;
};

app.use(
  cors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin || isAllowedCorsOrigin(origin) || process.env.NODE_ENV !== 'production') {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      }
    },
    credentials: true,
  })
);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan('dev'));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Serve uploaded media in local development mode
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Root & Health Check Endpoints
app.get(['/', '/api'], async (req: Request, res: Response) => {
  if (mongoose.connection.readyState === 0) {
    await connectDB().catch(() => {});
  }
  const db = getDbStatus();
  res.status(200).json({
    success: true,
    message: '🚀 IEEE STB KIET Backend API is live & operational',
    version: '1.0.1',
    database: db.status,
    databaseDetails: db,
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/api/health',
      events: '/api/events',
      expertTalks: '/api/expert-talks',
      members: '/api/members',
      activities: '/api/activities',
      content: '/api/content',
      research: '/api/research',
      publications: '/api/publications',
      sections: '/api/sections',
      sponsors: '/api/sponsors',
      social: '/api/social',
      dignitaries: '/api/dignitaries',
      forms: '/api/forms/active',
      connectTeam: '/api/connect-team/inbox',
      recruitment: '/api/recruitment',
      upload: '/api/upload',
    },
  });
});

app.get('/api/health', async (req: Request, res: Response) => {
  if (mongoose.connection.readyState === 0) {
    await connectDB().catch(() => {});
  }
  const db = getDbStatus();
  res.status(200).json({
    status: 'ok',
    service: 'IEEE Student Branch REST API',
    database: db.status,
    databaseDetails: db,
    timestamp: new Date().toISOString(),
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/roles', rolesRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/sections', sectionsRoutes);
app.use('/api/dignitaries', dignitariesRoutes);
app.use('/api/members', membersRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/expert-talks', expertTalksRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/research', researchRoutes);
app.use('/api/publications', publicationsRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/sponsors', sponsorsRoutes);
app.use('/api/recruitment', recruitmentRoutes);
app.use('/api/certificates', certificatesRoutes);
app.use('/api/dev-corner', devCornerRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/connect-team', connectTeamRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/upload', uploadRoutes);

// Global Error Handler
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled Server Error:', err);
  const status =
    err.code === 'LIMIT_FILE_SIZE'
      ? 413
      : err.name === 'MulterError' || err.name === 'ValidationError' || err.name === 'CastError'
      ? 400
      : err.status || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'An unexpected internal server error occurred',
    error: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
});

// 404 Route Catch-all
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `API endpoint ${req.method} ${req.originalUrl} not found`,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 IEEE STB Backend Server running on http://localhost:${PORT}`);
});

export default app;

