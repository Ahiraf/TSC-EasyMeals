import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const orderItemSchema = new mongoose.Schema(
  {
    food: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodItem',
      required: true,
    },
    foodName: {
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
  {
    _id: false,
  }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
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
      enum: ['bkash', 'nagad', 'cash'],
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
    pickupLocation: {
      type: String,
      default: 'TSC Cafeteria',
      trim: true,
    },
    pickupTime: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 60 * 60 * 1000),
    },
    stockReleased: {
      type: Boolean,
      default: false,
    },
    university: {
      type: String,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
      required: true,
    },
  },
  defaultSchemaOptions
);

const Order = mongoose.model('Order', orderSchema);

export default Order;
