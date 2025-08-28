// routes/content.routes.js
import { Router } from 'express';

const r = Router();

// Public content (no auth needed)
r.get('/best-practices', (req, res) => {
  res.json({
    items: [
      { stage: 'Pre-Sowing', tips: ['Test soil pH & OM', 'Climate-suited varieties', 'Raised beds for drainage'] },
      { stage: 'Crop Care', tips: ['IPM monitoring', 'Irrigate by soil moisture', 'Crop rotation'] },
      { stage: 'Post-Harvest', tips: ['Harvest at maturity index', 'Rapid precooling', 'Grade & package to spec'] }
    ]
  });
});

export default r;
