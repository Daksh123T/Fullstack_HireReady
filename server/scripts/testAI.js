import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import { generateQuestions } from '../services/questionGenerator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const run = async () => {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

  console.log('--- HireReady Gemini AI Test ---');
  console.log(`Model configured : ${model}`);
  console.log(
    `API key present  : ${Boolean(apiKey && apiKey !== 'your_gemini_api_key_here')}`
  );

  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error(
      '\nERROR: GEMINI_API_KEY is missing or still set to placeholder in server/.env.'
    );
    process.exitCode = 1;
    return;
  }

  try {
    await connectDB();

    console.log(
      '\nCalling generateQuestions("aptitude", "Quantitative", "medium", 3)...\n'
    );

    const { rawText, validated, questions } = await generateQuestions(
      'aptitude',
      'Quantitative',
      'medium',
      3,
      {
        bypassRateLimit: true,
        returnDebug: true,
        throwOnError: true,
      }
    );

    console.log('=== RAW MODEL RESPONSE ===');
    console.log(rawText || '(empty)');

    console.log('\n=== VALIDATED QUESTIONS ===');
    console.log(JSON.stringify(validated, null, 2));

    console.log(
      `\nResult: ${validated.length} valid question(s), ${questions.length} newly inserted into MongoDB (source: "ai").`
    );
  } catch (err) {
    console.error('\n=== AI TEST FAILED ===');
    console.error('Status / Code :', err?.status || err?.code || 'N/A');
    console.error('Error Message :', err?.message || err);
    if (err?.errorDetails) {
      console.error('Details       :', JSON.stringify(err.errorDetails, null, 2));
    }
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

run();
