// routes/soil.routes.js
import { Router } from 'express';
import { nanoid } from 'nanoid';
import db from '../db.js';
import { authRequired, requireRole } from '../auth.js';

const r = Router();

// Create
r.post('/', authRequired, (req, res) => {
  const { crop, area, location, preferredDate } = req.body || {};
  if (!crop || !area || !location || !preferredDate) return res.status(400).json({ error: 'Missing fields' });
  const id = nanoid(), ts = new Date().toISOString();
  db.prepare(`
    INSERT INTO soil_tests (id,user_id,crop,area,location,preferred_date,status,created_at,updated_at)
    VALUES (@id,@uid,@crop,@area,@location,@pd,'Pending',@ts,@ts)
  `).run({ id, uid: req.user.id, crop, area, location, pd: preferredDate, ts });
  res.status(201).json({ id, crop, area, location, preferredDate, status: 'Pending' });
});

// List (own)
r.get('/', authRequired, (req, res) => {
  const rows = db.prepare('SELECT * FROM soil_tests WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  res.json({ items: rows });
});

// Get by id (own or admin)
r.get('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM soil_tests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  if (row.user_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  res.json(row);
});

// Update (owner or admin). Admin may set result_json/status.
r.patch('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM soil_tests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const isOwner = row.user_id === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) return res.status(403).json({ error: 'Forbidden' });

  const { status, result } = req.body || {};
  const updates = [];
  if (status && ['Pending','Scheduled','In-Progress','Completed','Cancelled'].includes(status)) {
    updates.push({ k: 'status', v: status });
  }
  if (isAdmin && result) {
    updates.push({ k: 'result_json', v: JSON.stringify(result) });
  }
  if (updates.length === 0) return res.status(400).json({ error: 'No valid fields' });

  const setSql = updates.map(u => `${u.k} = ?`).join(', ');
  const vals = updates.map(u => u.v);
  vals.push(new Date().toISOString(), req.params.id);
  db.prepare(`UPDATE soil_tests SET ${setSql}, updated_at = ? WHERE id = ?`).run(...vals);

  const updated = db.prepare('SELECT * FROM soil_tests WHERE id = ?').get(req.params.id);
  res.json(updated);
});

// Delete (owner or admin)
r.delete('/:id', authRequired, (req, res) => {
  const row = db.prepare('SELECT * FROM soil_tests WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  if (row.user_id !== req.user.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
  db.prepare('DELETE FROM soil_tests WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Admin: list all
r.get('/admin/all/list', authRequired, requireRole('admin'), (req, res) => {
  const rows = db.prepare('SELECT * FROM soil_tests ORDER BY created_at DESC').all();
  res.json({ items: rows });
});

export default r;
