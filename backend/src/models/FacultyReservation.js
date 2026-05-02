import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const facultyReservationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    diningZone: {
      type: String,
      enum: ['quiet', 'general', 'collaborative'],
      required: true,
    },
    reservedDate: {
      type: Date,
      required: true,
      index: true,
    },
    timeSlot: {
      start: { type: String, required: true }, // e.g., "12:00"
      end: { type: String, required: true }, // e.g., "13:30"
    },
    seatsReserved: {
      type: Number,
      min: 1,
      max: 10,
      default: 1,
    },
    status: {
      type: String,
      enum: ['reserved', 'checked-in', 'completed', 'cancelled'],
      default: 'reserved',
      index: true,
    },
    collaborativeTableOpen: {
      type: Boolean,
      default: false,
    },
    allowedStudents: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    joinRequests: {
      type: [
        {
          student: mongoose.Schema.Types.ObjectId,
          status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
          requestedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
    },
    university: {
      type: String,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
      required: true,
    },
  },
  defaultSchemaOptions
);

const FacultyReservation = mongoose.model('FacultyReservation', facultyReservationSchema);

export default FacultyReservation;
