import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI?.trim() || '',
  JWT_SECRET: process.env.JWT_SECRET?.trim() || runtimeFallbackSecret,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
};
