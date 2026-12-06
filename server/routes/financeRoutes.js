import { Router } from 'express';
import {
  getFinanceSummary,
  createTransaction,
  deleteTransaction,
  createBill,
  toggleBillPaid,
} from '../controllers/financeController.js';

const router = Router();

router.get('/', getFinanceSummary);
router.post('/transactions', createTransaction);
router.delete('/transactions/:id', deleteTransaction);

router.post('/bills', createBill);
router.patch('/bills/:id/toggle', toggleBillPaid);

export default router;
