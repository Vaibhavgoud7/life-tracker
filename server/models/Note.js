import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, default: 'Untitled page', trim: true },
    content: { type: String, default: '' },
    plainPreview: { type: String, default: '' },
    dateString: {
      type: String,
      default: () => new Date().toISOString().slice(0, 10),
    },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('Note', noteSchema);
