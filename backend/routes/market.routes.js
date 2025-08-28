// routes/market.routes.js
import { Router } from 'express';
import { authRequired } from '../auth.js';

const r = Router();

// Simulated market endpoint
r.get('/prices', authRequired, (req, res) => {
  const q = (req.query.commodities || 'wheat,rice,cotton,maize')
    .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const base = { wheat: 2250, rice: 2600, cotton: 6300, maize: 1900 };
  const now = Date.now();
  const data = q.map(name => {
    const seed = base[name] || 2000;
    // pseudo-random walk
    const value = Math.round(seed + Math.sin(now/10000) * 10 + (Math.random() - .5) * 12);
    return { commodity: name, pricePerQuintal: Math.max(100, value), currency: 'INR', ts: new Date().toISOString() };
  });
  res.json({ items: data });
});

export default r;
