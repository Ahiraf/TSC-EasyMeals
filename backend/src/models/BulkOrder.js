import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const bulkOrderItemSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      trim: true,
      default: '',
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const bulkOrderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    meetingTitle: {
      type: String,
      required: true,
      trim: true,
    },
    meetingDate: {
      type: Date,
      required: true,
      index: true,
    },
    meetingTime: {
      type: String,
      required: true,
    },
    location: {
      type: String,
      enum: ['department', 'tsc'],
      required: true,
    },
    attendees: {
      type: Number,
      min: 1,
    },
    items: {
      type: [bulkOrderItemSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    mealSubtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    quietZoneBooking: {
      type: Boolean,
      default: false,
    },
    quietZoneCost: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid'],
      default: 'pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: ['bkash', 'nagad', 'cash', 'card'],
      default: 'cash',
    },
    bkashPaymentID: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    bkashTransactionID: {
      type: String,
      default: '',
      trim: true,
    },
    bkashPaymentStatus: {
      type: String,
      enum: ['', 'created', 'success', 'failed', 'cancelled'],
      default: '',
    },
    university: {
      type: String,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
      required: true,
    },
  },
  defaultSchemaOptions
);

const BulkOrder = mongoose.model('BulkOrder', bulkOrderSchema);

export default BulkOrder;
