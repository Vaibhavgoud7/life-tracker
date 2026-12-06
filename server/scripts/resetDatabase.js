import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Bill from '../models/Bill.js';
import CalendarEvent from '../models/CalendarEvent.js';
import DailyLog from '../models/DailyLog.js';
import LifeRule from '../models/LifeRule.js';
import Note from '../models/Note.js';
import Reminder from '../models/Reminder.js';
import TodayConfig from '../models/TodayConfig.js';
import Transaction from '../models/Transaction.js';

dotenv.config();

const resetDatabase = async () => {
  try {
    const connected = await connectDB();
    if (!connected) {
      throw new Error('Cannot reset application data without a MongoDB connection.');
    }

    const results = await Promise.all([
      ['daily logs', DailyLog.deleteMany({})],
      ['reminders', Reminder.deleteMany({})],
      ['calendar events', CalendarEvent.deleteMany({})],
      ['transactions', Transaction.deleteMany({})],
      ['bills', Bill.deleteMany({})],
      ['notes', Note.deleteMany({})],
      ['life rules', LifeRule.deleteMany({})],
      ['today configuration', TodayConfig.deleteMany({})],
    ].map(async ([name, deletion]) => [name, await deletion]));

    for (const [name, result] of results) {
      console.log(`[Reset] Removed ${result.deletedCount} ${name}.`);
    }
    console.log(`[Reset] Cleared application data from ${results.length} collections.`);
  } catch (error) {
    console.error('[Reset] Failed to clear application data:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

resetDatabase();
