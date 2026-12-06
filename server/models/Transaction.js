import mongoose from 'mongoose';

export const FINANCE_CATEGORIES = [
  'Groceries',
  'Rent',
  'Gas',
  'Bills & subscriptions',
  'Loans & credit cards',
  'Fun & entertainment',
  'Clothes',
  'Other',
  'Income',
];

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: FINANCE_CATEGORIES,
      default: 'Other',
    },
    date: {
      type: String,
      required: true,
      index: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    incomeSlot: {
      type: String,
      enum: ['Income 1', 'Income 2', null],
      default: null,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Transaction', transactionSchema);
