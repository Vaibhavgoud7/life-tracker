import mongoose from 'mongoose';

const scheduleItemSchema = new mongoose.Schema(
  {
    time: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const todoItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const trackerItemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    completed: { type: Boolean, default: false },
  },
  { _id: true }
);

const dailyLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dateString: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    scheduleItems: { type: [scheduleItemSchema], default: [] },
    todos: { type: [todoItemSchema], default: [] },
    trackers: { type: [trackerItemSchema], default: [] },
    dailyNote: { type: String, default: '' },
    waterGlasses: { type: Number, default: 0, min: 0, max: 16 },
    mood: {
      type: String,
      enum: ['Heavy', 'Low', 'Okay', 'Good', 'Bright', null],
      default: null,
    },
    energy: {
      type: Number,
      enum: [1, 2, 3, 4, 5, null],
      default: null,
    },
  },
  { timestamps: true }
);

dailyLogSchema.index({ userId: 1, dateString: 1 }, { unique: true });

export default mongoose.model('DailyLog', dailyLogSchema);
