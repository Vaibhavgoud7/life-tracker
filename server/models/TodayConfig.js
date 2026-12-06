import mongoose from 'mongoose';

const widgetConfigSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      enum: [
        'schedule',
        'todos',
        'mandatory',
        'dailyNote',
        'reminders',
        'water',
        'comingUp',
      ],
    },
    label: { type: String, required: true },
    visible: { type: Boolean, default: true },
    column: { type: Number, enum: [1, 2, 3], default: 2 },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const defaultTaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
  },
  { _id: true }
);

const todayConfigSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    key: { type: String, default: 'default' },
    widgets: { type: [widgetConfigSchema], default: [] },
    defaultMandatoryTasks: { type: [defaultTaskSchema], default: [] },
    waterGoal: { type: Number, default: 8, min: 1, max: 16 },
  },
  { timestamps: true }
);

todayConfigSchema.index({ userId: 1, key: 1 }, { unique: true });

export default mongoose.model('TodayConfig', todayConfigSchema);
