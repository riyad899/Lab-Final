import mongoose from 'mongoose';

const membershipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Plan',
      required: true,
    },
    start_date: {
      type: Date,
      required: true,
    },
    end_date: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

<<<<<<< HEAD
membershipSchema.index({ user: 1, end_date: -1 });
=======
membershipSchema.index({ user: 1, start_date: 1, end_date: 1 });
>>>>>>> fbfa6343643080e92ce499311133fd963e2000d3

export const Membership = mongoose.model('Membership', membershipSchema);
