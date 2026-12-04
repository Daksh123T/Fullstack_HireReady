import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import protect from './middleware/authMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import questionRoutes from './routes/questionRoutes.js';
import driveRoutes from './routes/driveRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import speechRoutes from './routes/speechRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const clientUrl = (process.env.CLIENT_URL || '').trim().replace(/\/+$/, '');
const allowedOrigins = Array.from(
  new Set(['http://localhost:5173', clientUrl].filter(Boolean))
);

const corsOptions = {
  origin(origin, callback) {
    // Allow requests without Origin header (e.g. health checks / curl / server-to-server)
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/+$/, '');
    if (allowedOrigins.includes(normalized)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('/{*splat}', cors(corsOptions));
app.use(express.json({ limit: '15mb' }));

// Ensure cached MongoDB Atlas connection before handling any request
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    return next();
  } catch (err) {
    return next(err);
  }
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'HireReady API' });
});

// Public auth routes
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/questions', protect, questionRoutes);
app.use('/api/drive', protect, driveRoutes);
app.use('/api/chat', protect, chatRoutes);
app.use('/api/speech', protect, speechRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);

  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors)[0]?.message || 'Validation error';
    return res.status(400).json({ message: firstMsg });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate entry detected' });
  }

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    message: err.message || 'Internal server error',
  });
});

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`HireReady server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

if (!process.env.VERCEL) {
  startServer();
}

export default app;
