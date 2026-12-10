import mongoose from 'mongoose';

const classBookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    class: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Class',
      required: true,
    },
    status: {
      type: String,
      enum: ['booked', 'confirmed', 'cancelled'],
      default: 'booked',
    },
  },
  {
    timestamps: true,
    collection: 'class_bookings',
  }
);

// Prevent duplicate active bookings for the same user & class while allowing re-booking after cancellation.
classBookingSchema.index(
  { user: 1, class: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'booked' },
  }
);
classBookingSchema.index({ class: 1, status: 1 });
classBookingSchema.index({ user: 1, status: 1 });

export const ClassBooking = mongoose.model('ClassBooking', classBookingSchema);
