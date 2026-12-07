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
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },
  },
  {
    collection: 'class_bookings',
    timestamps: true,
  }
);

classBookingSchema.index({ class: 1, status: 1 });

export const ClassBooking = mongoose.model('ClassBooking', classBookingSchema);
