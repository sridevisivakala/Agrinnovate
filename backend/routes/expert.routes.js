// routes/expert.routes.js
import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db.js';
import { authRequired, requireRole } from '../auth.js';

const r = Router();

// Create ticket
r.post('/tickets', authRequired, (req, res) => {
  const { crop, question, contact } = req.body || {};
  if (!crop || !question || !contact) return res.status(400).json({ error: 'Missing fields' });
  const id = nanoid(), ts = new Date().toISOString();
  db.prepare(`
    INSERT INTO expert_tickets (id,user_id,crop,question,contact,status,created_at,updated_at)
    VALUES (@id,@uid,@crop,@q,@contact,'Open',@ts,@ts)
  `).run({ id, uid: req.user.id, crop, q: question, contact, ts });
  res.status(201).json({ id, status:'Open' });
});

// List own tickets
r.get('/tickets', authRequired, (req, res) => {
  const rows = db.prepare('SELECT * FROM expert_tickets WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ items: rows });
});

// Admin/Expert: list all
r.get('/admin/tickets', authRequired, requireRole('admin','expert'), (req, res) => {
  const rows = db.prepare('SELECT * FROM expert_tickets ORDER BY created_at DESC').all();
  res.json({ items: rows });
});

// Update status (admin/expert)
r.patch('/tickets/:id', authRequired, requireRole('admin','expert'), (req, res) => {
  const { status } = req.body || {};
  if (!['Open','In-Progress','Answered','Closed'].includes(status || '')) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const row = db.prepare('SELECT * FROM expert_tickets WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE expert_tickets SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, new Date().toISOString(), req.params.id);
  res.json(db.prepare('SELECT * FROM expert_tickets WHERE id = ?').get(req.params.id));
});

export default r;
