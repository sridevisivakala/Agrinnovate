
// routes/auth.routes.js
import { Router } from 'express';
import db from '../db.js';
import { signToken, authRequired } from '../auth.js';
import { nanoid } from 'nanoid';
import bcrypt from 'bcrypt';

const r = Router();

r.post('/register', async (req, res) => {
  const { name, contact, password, role = 'farmer' } = req.body || {};
  if (!name || !contact || !password) return res.status(400).json({ error: 'Missing fields' });
  if (!['farmer', 'expert', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });

  try {
    const hash = await bcrypt.hash(password, 10);
    const id = nanoid();
    const ts = new Date().toISOString();
    db.prepare(`
      INSERT INTO users (id,name,contact,password_hash,role,created_at)
      VALUES (@id,@name,@contact,@hash,@role,@ts)
    `).run({ id, name, contact, hash, role, ts });
    const token = signToken({ id, name, contact, role });
    res.json({ token, user: { id, name, contact, role } });
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({ error: 'Contact already registered' });
    res.status(500).json({ error: 'Registration failed' });
  }
});

r.post('/login', async (req, res) => {
  const { contact, password } = req.body || {};
  if (!contact || !password) return res.status(400).json({ error: 'Missing fields' });
  const u = db.prepare('SELECT * FROM users WHERE contact = ?').get(contact);
  if (!u) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, u.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = signToken({ id: u.id, name: u.name, contact: u.contact, role: u.role });
  res.json({ token, user: { id: u.id, name: u.name, contact: u.contact, role: u.role } });
});

r.get('/me', authRequired, (req, res) => {
  const u = db.prepare('SELECT id,name,contact,role,created_at FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: u });
});

export default r;
