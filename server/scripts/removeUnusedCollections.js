import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';

dotenv.config();

const RETIRED_COLLECTIONS = ['habits', 'groceryitems', 'routinecycles'];

const removeUnusedCollections = async () => {
  try {
    const connected = await connectDB();
    if (!connected) {
      throw new Error('Cannot remove retired collections without a MongoDB connection.');
    }

    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('MongoDB connection is missing its database handle.');
    }

    const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).filter(
      ({ name }) => RETIRED_COLLECTIONS.includes(name)
    );

    for (const { name } of collections) {
      await db.dropCollection(name);
      console.log(`[Cleanup] Dropped retired collection "${name}".`);
    }

    if (collections.length === 0) {
      console.log('[Cleanup] No retired collections found.');
    }
  } catch (error) {
    console.error('[Cleanup] Failed to remove retired collections:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

removeUnusedCollections();
