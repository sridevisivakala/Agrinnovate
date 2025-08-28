// routes/disease.routes.js
import { Router } from 'express';
import multer from 'multer';
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';
import db from '../db.js';
import { authRequired } from '../auth.js';
import { nanoid } from 'nanoid';

const r = Router();

const dir = process.env.UPLOAD_DIR || 'uploads';
if (!existsSync(dir)) mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dir),
  filename: (req, file, cb) => {
    const ext = (file.mimetype.split('/')[1] || 'bin').replace(/[^a-z0-9]/gi,'');
    cb(null, `${Date.now()}-${nanoid()}.${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(png|jpe?g|webp)$/i.test(file.mimetype)) return cb(new Error('Invalid file type'));
    cb(null, true);
  }
});

r.post('/analyze', authRequired, upload.single('image'), (req, res) => {
  // Store upload reference
  const id = nanoid();
  db.prepare(`
    INSERT INTO uploads (id,user_id,path,mime,created_at)
    VALUES (@id,@uid,@path,@mime,@ts)
  `).run({ id, uid: req.user.id, path: req.file.path, mime: req.file.mimetype, ts: new Date().toISOString() });

  // Mock inference (simple random mapping)
  const options = [
    { label: 'Possible Nitrogen Deficiency', tips: ['Apply balanced NPK as per soil report', 'Split-apply urea'] },
    { label: 'Possible Leaf Spot / Blight', tips: ['Remove infected leaves', 'Copper-based fungicide per label'] },
    { label: 'Possible Powdery Mildew', tips: ['Improve air flow', 'Use sulfur spray'] },
    { label: 'Healthy / Inconclusive', tips: ['Monitor and recheck in 3–5 days'] }
  ];
  const result = options[Math.floor(Math.random() * options.length)];
  const response = {
    uploadId: id,
    file: { name: req.file.filename, mime: req.file.mimetype, size: req.file.size },
    diagnosis: result.label,
    confidence: Math.floor(60 + Math.random() * 35),
    tips: result.tips
  };
  res.json(response);
});

export default r;
