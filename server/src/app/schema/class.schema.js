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
<<<<<<< HEAD
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: 'capacity must be an integer',
      },
=======
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
    },
  },
  { timestamps: true }
);

<<<<<<< HEAD
export const Class = mongoose.model('Class', classSchema);
=======
classSchema.index({ start_at: 1 });

export const GymClass = mongoose.model('Class', classSchema);
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3
