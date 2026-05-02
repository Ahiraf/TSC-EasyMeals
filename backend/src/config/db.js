import mongoose from 'mongoose';

export const connectDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/easymeals_university';

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });

    console.log('MongoDB connected');
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Cannot connect to MongoDB at ${mongoUri}. Start MongoDB and verify backend/.env (MONGODB_URI, JWT_SECRET). Original error: ${details}`
    );
  }
};
