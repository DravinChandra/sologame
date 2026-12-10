
import 'dotenv/config';

import dns from 'node:dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cron from 'node-cron';
import mongoose from 'mongoose';

// Routes
import auth, { protect } from './routes/auth.js';
import quests from './routes/quests.js';
import penalties from './routes/penalties.js';
import research from './routes/research.js';
import accountability from './routes/accountability.js';

import avatar from './routes/avatar.js';
import characterRoutes from './routes/Character.js';
import aiRoutes from './routes/ai.js';
import inventoryRoutes from './routes/inventory.js';

// Services
import { evaluateOverdue } from './services/game.js';

// ------------------------------------
// CONFIGURATION
// ------------------------------------

const PORT = process.env.PORT || 4000;

const app = express();

// Vercel frontend URL goes in Render environment variables.
// Multiple origins can be separated by commas.
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.CORS_ORIGINS || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
];

app.disable('x-powered-by');

// ------------------------------------
// GLOBAL MIDDLEWARE
// ------------------------------------

app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    // Allow requests without Origin (health checks, server clients).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    console.warn('Blocked CORS origin:', origin);
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true
}));

app.use(express.json({
  limit: '1mb'
}));

app.use(express.urlencoded({
  extended: true
}));

// ------------------------------------
// HEALTH CHECK
// ------------------------------------

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'SOLO SYSTEM API is running',
    database:
      mongoose.connection.readyState === 1
        ? 'Connected'
        : 'Disconnected',
    environment: process.env.NODE_ENV || 'development'
  });
});

// ------------------------------------
// AUTHENTICATION
// ------------------------------------

app.use('/api/auth', auth);

// ------------------------------------
// PROTECTED ROUTES
// ------------------------------------

app.use('/api/ai', protect, aiRoutes);

app.use('/api/inventory', protect, inventoryRoutes);

app.use('/api/character', protect, characterRoutes);

app.use('/api/quests', protect, quests);

app.use('/api/penalties', protect, penalties);

app.use('/api/research', protect, research);

app.use('/api/accountability', protect, accountability);

app.use('/api/avatar', protect, avatar);

// ------------------------------------
// API 404 HANDLER
// ------------------------------------

app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'API endpoint not found',
    path: req.originalUrl
  });
});

// ------------------------------------
// GLOBAL ERROR HANDLER
// ------------------------------------

app.use((err, req, res, next) => {
  console.error('API Error:', err);

  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      error: err.issues
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      error: 'Duplicate record already exists'
    });
  }

  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      success: false,
      error: 'Origin not allowed'
    });
  }

  return res.status(500).json({
    success: false,
    error: 'Internal Server Error'
  });
});

// ------------------------------------
// START SERVER
// ------------------------------------

async function startServer() {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI is missing');
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing');
    }

    console.log('Connecting to MongoDB...');

    await mongoose.connect(process.env.MONGO_URI);

    console.log('MongoDB Connected Successfully');

    // Overdue quest checker
    cron.schedule('*/30 * * * *', async () => {
      try {
        await evaluateOverdue();
        console.log('Overdue quests checked');
      } catch (error) {
        console.error('Cron Job Error:', error);
      }
    });

    // Render requires binding to 0.0.0.0
    const server = app.listen(PORT, '0.0.0.0', () => {
      console.log('--------------------------------');
      console.log('SOLO SYSTEM BACKEND STARTED');
      console.log(`Port: ${PORT}`);
      console.log('Host: 0.0.0.0');
      console.log('/api/health is available');
      console.log('Database: Connected');
      console.log('--------------------------------');
    });

    server.on('error', error => {
      console.error('HTTP Server Error:', error);
    });

  } catch (error) {
    console.error('BACKEND STARTUP FAILED:');
    console.error(error);
    process.exit(1);
  }
}

startServer();
