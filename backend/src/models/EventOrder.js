import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const eventItemSchema = new mongoose.Schema(
  {
    itemId: {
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

const eventOrderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    eventName: {
      type: String,
      required: true,
      trim: true,
    },
    eventDate: {
      type: Date,
      required: true,
      index: true,
    },
    venue: {
      type: String,
      required: true,
      trim: true,
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: 1,
    },
    items: {
      type: [eventItemSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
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
      default: 'bkash',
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

const EventOrder = mongoose.model('EventOrder', eventOrderSchema);

export default EventOrder;
