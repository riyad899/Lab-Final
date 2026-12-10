import mongoose from 'mongoose';

const planSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    duration_days: {
      type: Number,
      required: true,
      min: 7,
      max: 365,
      validate: {
        validator: Number.isInteger,
        message: 'duration_days must be an integer',
      },
    },
    price: {
      type: Number,
      required: true,
      validate: {
        validator: (value) => typeof value === 'number' && value > 0,
        message: 'price must be greater than 0',
      },
    },
  },
  { timestamps: true }
);

export const Plan = mongoose.model('Plan', planSchema);
