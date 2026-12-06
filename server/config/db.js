import mongoose from 'mongoose';

let isConnected = false;

export const connectDB = async () => {
  const uri = process.env.MONGO_URI?.trim();

  if (!uri) {
    console.warn(
      '[DB] MONGO_URI is not set in server/.env. Running API in disconnected mode until a MongoDB connection string is provided.'
    );
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    console.log(`[DB] MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
    return true;
  } catch (error) {
    isConnected = false;
    console.error(`[DB] MongoDB connection error: ${error.message}`);
    return false;
  }
};

export const getDBStatus = () => {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1 || isConnected,
    state: stateMap[readyState] || 'disconnected',
  };
};
