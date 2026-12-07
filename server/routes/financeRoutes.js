import { Router } from 'express';
import {
  getFinanceSummary,
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  createBill,
  updateBill,
  toggleBillPaid,
} from '../controllers/financeController.js';

const router = Router();

router.get('/', getFinanceSummary);
router.get('/transactions', getTransactions);
router.post('/transactions', createTransaction);
router.put('/transactions/:id', updateTransaction);
router.delete('/transactions/:id', deleteTransaction);

router.post('/bills', createBill);
router.put('/bills/:id', updateBill);
router.patch('/bills/:id/toggle', toggleBillPaid);

export default router;
