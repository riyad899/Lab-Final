import mongoose from 'mongoose';

const classSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    trainer: {
      type: String,
      required: true,
      trim: true,
    },
    start_at: {
      type: Date,
      required: true,
    },
    capacity: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  { timestamps: true }
);

classSchema.index({ start_at: 1 });

export const GymClass = mongoose.model('Class', classSchema);
