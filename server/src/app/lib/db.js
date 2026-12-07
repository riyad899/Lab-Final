import mongoose from 'mongoose';
import { envVars } from '../config/env.js';

/**
 * Connect to MongoDB using the configured MONGODB_URI.
 */
export async function connectDB() {
  if (!envVars.MONGODB_URI) {
    throw new Error('MONGODB_URI is not defined in environment variables');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const conn = await mongoose.connect(envVars.MONGODB_URI);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}
