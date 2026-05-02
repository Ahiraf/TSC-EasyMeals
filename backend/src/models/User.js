import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { defaultSchemaOptions } from './schemaOptions.js';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    university: {
      type: String,
      required: true,
      enum: ['BUET', 'CUET', 'KUET', 'RUET'],
    },
    role: {
      type: String,
      required: true,
      enum: ['student', 'faculty', 'admin'],
      default: 'student',
    },
    emailVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationTokenExpiresAt: {
      type: Date,
      select: false,
    },
    // Faculty Verification
    isFacultyVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    facultyVerifiedAt: {
      type: Date,
      default: null,
    },
    department: {
      type: String,
      trim: true,
      default: null,
    },
    // Faculty Preferences
    preferredDiningZone: {
      type: String,
      enum: ['quiet', 'general', 'collaborative'],
      default: 'general',
    },
    preorderEnabled: {
      type: Boolean,
      default: true,
    },
    // Feedback & Support
    feedbackPreference: {
      type: String,
      enum: ['named', 'anonymous'],
      default: 'named',
    },
    blockList: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    reportedUsers: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'User',
      default: [],
    },
    // Notifications
    notificationPreferences: {
      mealReady: { type: Boolean, default: true },
      crowdAlerts: { type: Boolean, default: true },
      specialMenu: { type: Boolean, default: true },
      preorderReminder: { type: Boolean, default: true },
    },
  },
  defaultSchemaOptions
);

userSchema.methods.comparePassword = async function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

const User = mongoose.model('User', userSchema);

export default User;
