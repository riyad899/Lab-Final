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
<<<<<<< HEAD
      min: 7,
      max: 365,
      validate: {
        validator: Number.isInteger,
        message: 'duration_days must be an integer',
      },
=======
      min: 1,
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
    },
    price: {
      type: Number,
      required: true,
<<<<<<< HEAD
      validate: {
        validator: (value) => typeof value === 'number' && value > 0,
        message: 'price must be greater than 0',
      },
=======
      min: 0,
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
    },
  },
  { timestamps: true }
);

export const Plan = mongoose.model('Plan', planSchema);
