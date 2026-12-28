import dotenv from 'dotenv';
import { disconnectDatabase } from '../config/prisma.js';
import { processDailyReminderJob } from '../jobs/reminderJob.js';

dotenv.config();

const dateArg = process.argv[2] || undefined;

const run = async () => {
  try {
    const summary = await processDailyReminderJob({ date: dateArg });
    console.log(
      `[Reminder Job Summary] Date: ${summary.date} | Patients checked: ${summary.checkedPatients} | Reminders logged: ${summary.remindersSent}`
    );
  } catch (error) {
    console.error('Reminder job failed:', error.message);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
};

run();
