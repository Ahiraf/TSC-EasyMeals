import mongoose from 'mongoose';
import { defaultSchemaOptions } from './schemaOptions.js';

const foodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    mealType: {
      type: String,
      required: true,
      enum: ['breakfast', 'lunch', 'evening'],
      index: true,
    },
    availability: {
      type: String,
      required: true,
      enum: ['enough', 'limited', 'sold-out'],
      default: 'enough',
    },
    stockQuantity: {
      type: Number,
      default: 100,
      min: 0,
    },
    imageUrl: {
      type: String,
      default: '',
      trim: true,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  defaultSchemaOptions
);

const FoodItem = mongoose.model('FoodItem', foodItemSchema);

export default FoodItem;
