import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const facultyFeedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    feedbackType: {
      type: String,
      enum: ['suggestion', 'complaint', 'praise', 'bug-report'],
      required: true,
    },
    category: {
      type: String,
      enum: ['food-quality', 'cleanliness', 'service', 'pricing', 'menu', 'facility', 'other'],
      required: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in-progress', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    adminResponse: {
      respondedBy: mongoose.Schema.Types.ObjectId,
      response: String,
      respondedAt: Date,
    },
    university: {
      type: String,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
      required: true,
    },
  },
  defaultSchemaOptions
);

const FacultyFeedback = mongoose.model('FacultyFeedback', facultyFeedbackSchema);

export default FacultyFeedback;
