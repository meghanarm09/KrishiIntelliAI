import dotenv from 'dotenv';
import { connectDB, disconnectDB } from '../config/db.js';
import { seedDatabase } from './seedData.js';

dotenv.config();

const run = async () => {
  try {
    console.log('[Seed Script] Connecting to database...');
    const conn = await connectDB();
    if (!conn) {
      console.error('[Seed Script Error] Database connection could not be established. Please verify MONGODB_URI in backend/.env.');
      process.exit(1);
    }
    await seedDatabase();
    await disconnectDB();
    console.log('[Seed Script] Database seed process finished.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Script Error]', error);
    process.exit(1);
  }
};

run();
