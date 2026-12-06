import mongoose from 'mongoose';

const billSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, default: 'Bills & subscriptions' },
    dueDay: { type: Number, required: true, min: 1, max: 31 },
    monthKey: {
      type: String,
      required: true,
      index: true,
      match: /^\d{4}-\d{2}$/,
    },
    isPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Bill', billSchema);
