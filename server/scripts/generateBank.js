import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Question from '../models/Question.js';
import { generateQuestions } from '../services/questionGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const BANK_PLAN = [
  { round: 'aptitude', topics: ['Quantitative', 'Logical', 'Verbal'] },
  { round: 'technical', topics: ['DBMS', 'OS', 'DSA', 'OOP'] },
];
const DIFFICULTIES = ['easy', 'medium', 'hard'];
const QUESTIONS_PER_CALL = 5;
const DELAY_BETWEEN_CALLS_MS = 2000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const run = async () => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

  console.log('--- HireReady AI Question Bank Pre-Generator ---');
  console.log(`Model configured : ${model}`);

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error(
      'ERROR: GEMINI_API_KEY is missing or still set to placeholder in server/.env.'
    );
    process.exitCode = 1;
    return;
  }

  const tasks = [];
  for (const { round, topics } of BANK_PLAN) {
    for (const topic of topics) {
      for (const difficulty of DIFFICULTIES) {
        tasks.push({ round, topic, difficulty });
      }
    }
  }

  let totalInserted = 0;
  let failureCount = 0;

  try {
    await connectDB();

    for (let idx = 0; idx < tasks.length; idx += 1) {
      const { round, topic, difficulty } = tasks[idx];
      const prefix = `[${idx + 1}/${tasks.length}] ${round} / ${topic} / ${difficulty}`;

      try {
        const { validated, questions } = await generateQuestions(
          round,
          topic,
          difficulty,
          QUESTIONS_PER_CALL,
          {
            bypassRateLimit: true,
            returnDebug: true,
            throwOnError: true,
          }
        );

        totalInserted += questions.length;
        console.log(
          `${prefix} -> validated ${validated.length}, saved ${questions.length} new AI question(s)`
        );
      } catch (err) {
        failureCount += 1;
        console.error(
          `${prefix} -> FAILED (skipping): ${err?.message || err}`
        );
      }

      if (idx < tasks.length - 1) {
        await sleep(DELAY_BETWEEN_CALLS_MS);
      }
    }

    // Print final counts per topic & difficulty from MongoDB
    const counts = await Question.aggregate([
      {
        $group: {
          _id: {
            round: '$round',
            topic: '$topic',
            difficulty: '$difficulty',
            source: '$source',
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: {
          '_id.round': 1,
          '_id.topic': 1,
          '_id.difficulty': 1,
        },
      },
    ]);

    const summaryMap = new Map();
    for (const { round, topic, difficulty } of tasks) {
      summaryMap.set(`${round}|${topic}|${difficulty}`, {
        round,
        topic,
        difficulty,
        ai: 0,
        seed: 0,
      });
    }

    for (const row of counts) {
      const round = row._id.round || 'unknown';
      const topic = row._id.topic || 'unknown';
      const difficulty = row._id.difficulty || 'unspecified';
      const key = `${round}|${topic}|${difficulty}`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          round,
          topic,
          difficulty,
          ai: 0,
          seed: 0,
        });
      }
      const entry = summaryMap.get(key);
      if (row._id.source === 'ai') entry.ai += row.count;
      else entry.seed += row.count;
    }

    console.log('\n=== FINAL QUESTION COUNTS PER TOPIC & DIFFICULTY ===');
    for (const entry of summaryMap.values()) {
      console.log(
        `${String(entry.round).padEnd(10)} | ${String(entry.topic).padEnd(22)} | ${String(entry.difficulty).padEnd(11)} | AI: ${String(entry.ai).padStart(3)} | Seed: ${String(entry.seed).padStart(3)}`
      );
    }

    console.log(
      `\nDone. Newly inserted AI questions: ${totalInserted}. Skipped failures: ${failureCount}.`
    );
  } catch (err) {
    console.error('Fatal error running generateBank:', err?.message || err);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

run();
