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

app.use(cors());
app.use(express.json({ limit: '15mb' }));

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

startServer();
