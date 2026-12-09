
import 'dotenv/config';

import dns from 'node:dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cron from 'node-cron';
import mongoose from 'mongoose';

import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

// Configuration
const PORT = process.env.PORT || 4000;

const dist = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../client/dist'
);

// Express application
const app = express();

// ------------------------------------
// GLOBAL MIDDLEWARE
// ------------------------------------

app.use(helmet());

app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://127.0.0.1:5173'
  ],
  credentials: true
}));

// Parse JSON request bodies BEFORE routes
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
        : 'Disconnected'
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
// FRONTEND STATIC FILES
// ------------------------------------

app.use(express.static(dist));

app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(
    path.join(dist, 'index.html')
  );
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
      throw new Error('MONGO_URI is missing in .env');
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is missing in .env');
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

    const server = app.listen(PORT, '127.0.0.1', () => {
      console.log('--------------------------------');
      console.log('SOLO SYSTEM BACKEND STARTED');
      console.log(`Server: http://127.0.0.1:${PORT}`);
      console.log(`Health: http://127.0.0.1:${PORT}/api/health`);
      console.log('Database: Connected');
      console.log('--------------------------------');
    });

    server.on('error', (error) => {
      console.error('HTTP Server Error:', error);
    });

  } catch (error) {
    console.error('BACKEND STARTUP FAILED:');
    console.error(error);
    process.exit(1);
  }
}

startServer();
