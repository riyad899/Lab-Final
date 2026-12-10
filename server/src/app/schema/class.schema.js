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
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'capacity must be an integer',
      },
    },
  },
  { timestamps: true }
);

classSchema.index({ start_at: 1 });

export const Class = mongoose.model('Class', classSchema);
export const GymClass = Class;
