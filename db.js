import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';
import { seedDatabaseIfEmpty } from '../utils/seedData.js';

let memoryServer = null;
let isConnected = false;

export async function connectDB() {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = env.MONGODB_URI;

  if (!uri) {
    console.log('[MongoDB] No MONGODB_URI configured. Starting embedded MongoDB server...');
    memoryServer = await MongoMemoryServer.create({
      instance: {
        dbName: 'campuscare',
      },
    });
    uri = memoryServer.getUri();
    console.log('[MongoDB] Embedded MongoDB server ready.');
  }

  await mongoose.connect(uri, {
    dbName: 'campuscare',
  });

  isConnected = true;
  console.log(`[MongoDB] Connected to database: ${mongoose.connection.name}`);

  await seedDatabaseIfEmpty();

  return mongoose.connection;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  isConnected = false;
}
