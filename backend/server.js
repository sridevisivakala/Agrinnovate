// server.js
import express from 'express';
import dotenv from 'dotenv';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import { initDB } from './db.js';

// ✅ Commented OUT all route imports
  import authRoutes from './routes/auth.routes.js';
// import soilRoutes from './routes/soil.routes.js';
// import expertRoutes from './routes/expert.routes.js';
// import diseaseRoutes from './routes/disease.routes.js';
// import marketRoutes from './routes/market.routes.js';
// import contentRoutes from './routes/content.routes.js';

dotenv.config();
const app = express();
const __dirname = dirname(fileURLToPath(import.meta.url));

// ✅ Initialize DB
initDB();

// ✅ Security + Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', 1);

// ✅ CORS (set frontend URL here)
const origin = process.env.CORS_ORIGIN || "http://localhost:3000"; 
app.use(cors({ origin, credentials: true }));

// ✅ File uploads dir
app.use('/uploads', (req, res, next) => {
  const dir = process.env.UPLOAD_DIR || 'uploads';
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  express.static(join(__dirname, dir))(req, res, next);
});

// ✅ Rate limiting
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 120, 
  standardHeaders: 'draft-7'
});
app.use('/api', limiter);

// ✅ Health check
app.get('/health', (req, res) => res.json({ ok: true, ts: new Date().toISOString() }));

// ✅ Commented OUT all route usage
   app.use('/api/auth', authRoutes);
// app.use('/api/soil-tests', soilRoutes);
// app.use('/api/experts', expertRoutes);
// app.use('/api/disease', diseaseRoutes);
// app.use('/api/market', marketRoutes);
// app.use('/api', contentRoutes);

// ✅ 404 & error handler
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(400).json({ error: err.message || 'Bad request' });
});

// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 AgrInnovate API running on http://localhost:${PORT}`));
