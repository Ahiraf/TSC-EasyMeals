import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const galleryImageSchema = new mongoose.Schema(
  {
    caption: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      default: 'events',
      trim: true,
    },
    campus: {
      type: String,
      required: true,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    photographer: {
      type: String,
      default: 'EasyMeals',
      trim: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  defaultSchemaOptions
);

const GalleryImage = mongoose.model('GalleryImage', galleryImageSchema);

export default GalleryImage;
