import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const facultyBillingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    month: {
      type: Date,
      required: true,
      index: true,
    },
    orders: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Order',
      default: [],
    },
    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    discountApplied: {
      percentage: { type: Number, default: 15 },
      amount: { type: Number, default: 0 },
    },
    netAmount: {
      type: Number,
      default: 0,
    },
    paidAmount: {
      type: Number,
      default: 0,
    },
    remainingAmount: {
      type: Number,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'partial', 'paid'],
      default: 'pending',
      index: true,
    },
    invoiceNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    pdfGenerated: {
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

const FacultyBilling = mongoose.model('FacultyBilling', facultyBillingSchema);

export default FacultyBilling;
