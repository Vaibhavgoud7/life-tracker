import { Router } from 'express';
import {
  getRules,
  createRule,
  updateRule,
  deleteRule,
} from '../controllers/lifestyleController.js';

const router = Router();

// Personal Life Rules
router.get('/rules', getRules);
router.post('/rules', createRule);
router.put('/rules/:id', updateRule);
router.delete('/rules/:id', deleteRule);

export default router;
