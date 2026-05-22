import mongoose from 'mongoose';
import { config } from './config.js';

let connectPromise = null;

export async function connectDb() {
  if (!config.mongoUri) {
    throw new Error('MONGO_URI is not set');
  }
  if (!connectPromise) {
    mongoose.set('strictQuery', true);
    connectPromise = mongoose.connect(config.mongoUri).then((m) => {
      console.log(`[db] connected: ${m.connection.name}`);
      return m;
    });
  }
  return connectPromise;
}

export function dbState() {
  // 0 disconnected, 1 connected, 2 connecting, 3 disconnecting
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return states[mongoose.connection.readyState] || 'unknown';
}
