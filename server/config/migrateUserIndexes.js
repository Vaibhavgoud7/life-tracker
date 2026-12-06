import DailyLog from '../models/DailyLog.js';
import TodayConfig from '../models/TodayConfig.js';
import User from '../models/User.js';

const dropLegacyIndex = async (collection, name) => {
  try {
    await collection.dropIndex(name);
  } catch (error) {
    if (error.code !== 26 && error.code !== 27) throw error;
  }
};

export const migrateUserIndexes = async () => {
  await dropLegacyIndex(DailyLog.collection, 'dateString_1');
  await dropLegacyIndex(TodayConfig.collection, 'key_1');
  await Promise.all([User.createIndexes(), DailyLog.createIndexes(), TodayConfig.createIndexes()]);
};
