import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, getDBStatus } from './config/db.js';
import { migrateUserIndexes } from './config/migrateUserIndexes.js';
import authRoutes from './routes/authRoutes.js';
import requireAuth from './middleware/requireAuth.js';
import dailyRoutes from './routes/dailyRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import noteRoutes from './routes/noteRoutes.js';
import lifestyleRoutes from './routes/lifestyleRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS policy blocked origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

app.get('/', (req, res) => {
  res.json({
    service: 'life-os-api',
    message: 'Life OS API is running.',
    health: '/api/health',
  });
});

// Health & MongoDB sync status endpoint
app.get('/api/health', (req, res) => {
  const db = getDBStatus();
  res.json({
    ok: true,
    service: 'life-os-api',
    timestamp: new Date().toISOString(),
    db,
  });
});

let initializationPromise;

const initialize = async () => {
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET, 'utf8') < 32) {
    throw new Error('Set JWT_SECRET to a random value of at least 32 bytes.');
  }
  const connected = await connectDB();
  if (connected) await migrateUserIndexes();
};

const initializeOnce = () => {
  if (!initializationPromise) initializationPromise = initialize();
  return initializationPromise;
};

app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  initializeOnce().then(() => next()).catch(next);
});

// Require live MongoDB connection for persistence routes
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  const { connected } = getDBStatus();
  if (!connected) {
    return res.status(503).json({
      message: 'MongoDB is not connected. Add your MONGO_URI to server/.env and restart the server.',
      code: 'DB_DISCONNECTED',
    });
  }
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api', requireAuth);
app.use('/api/daily', dailyRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/lifestyle', lifestyleRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  console.error('[API Error]', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

const startServer = async () => {
  await initializeOnce();
  app.listen(PORT, () => {
    console.log(`[API] Life OS server listening on http://localhost:${PORT}`);
  });
};

export default app;

if (!process.env.VERCEL) {
  startServer().catch((error) => {
    console.error(`[API] Startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}
