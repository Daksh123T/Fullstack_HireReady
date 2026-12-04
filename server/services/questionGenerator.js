import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { waitUntil } from '@vercel/functions';
import Question, { computeQuestionHash } from '../models/Question.js';

const VALID_ROUNDS = ['aptitude', 'technical'];
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];

// Background rate-limiting configuration
const BUCKET_COOLDOWN_MS = 60 * 1000;
const GLOBAL_MIN_INTERVAL_MS = 2 * 1000;
const GLOBAL_MAX_CALLS_PER_MIN = 15;
export const AI_REPLENISH_THRESHOLD = 8;

const inFlightBuckets = new Set();
const lastBucketCallAt = new Map();
const recentCallTimestamps = [];

let lastGenerationError = null;

const recordGenerationError = (context, errOrMsg) => {
  const message =
    typeof errOrMsg === 'string'
      ? errOrMsg
      : errOrMsg?.message || String(errOrMsg || 'Unknown error');
  lastGenerationError = {
    message: `[${context}] ${message}`,
    at: new Date().toISOString(),
  };
};

export const getAiStatusMeta = () => {
  dotenv.config();
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  const apiKeyPresent = Boolean(apiKey && apiKey !== 'your_gemini_api_key_here');
  return {
    apiKeyPresent,
    model: (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
    lastError: lastGenerationError,
  };
};

/**
 * Strips markdown ```json ... ``` or ``` ... ``` fences before JSON.parse.
 */
export const stripJsonFences = (rawText = '') => {
  const trimmed = String(rawText || '').trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
};

/**
 * Validates and normalizes a single generated MCQ object.
 * Returns null if any validation rule fails.
 */
export const validateGeneratedQuestion = (
  item,
  round,
  fallbackTopic,
  fallbackDifficulty = 'medium'
) => {
  if (!item || typeof item !== 'object') return null;

  const question = typeof item.question === 'string' ? item.question.trim() : '';
  if (question.length < 10) return null;

  if (!Array.isArray(item.options) || item.options.length !== 4) return null;
  const options = item.options.map((opt) =>
    typeof opt === 'string' ? opt.trim() : String(opt ?? '').trim()
  );
  if (options.some((opt) => opt.length === 0)) return null;
  if (new Set(options.map((opt) => opt.toLowerCase())).size !== 4) return null;

  const answer = typeof item.answer === 'string' ? item.answer.trim() : '';
  if (!answer || !options.includes(answer)) return null;

  const explanation =
    typeof item.explanation === 'string' ? item.explanation.trim() : '';
  if (explanation.length === 0) return null;

  const topic =
    typeof item.topic === 'string' && item.topic.trim()
      ? item.topic.trim()
      : String(fallbackTopic || '').trim();
  if (!topic) return null;

  const rawDiff =
    typeof item.difficulty === 'string'
      ? item.difficulty.trim().toLowerCase()
      : '';
  const difficulty = VALID_DIFFICULTIES.includes(rawDiff)
    ? rawDiff
    : VALID_DIFFICULTIES.includes(String(fallbackDifficulty).toLowerCase())
      ? String(fallbackDifficulty).toLowerCase()
      : 'medium';

  return {
    round,
    topic,
    difficulty,
    question,
    options,
    answer,
    explanation,
    source: 'ai',
    questionHash: computeQuestionHash(round, question),
  };
};

const canCallGenerator = (bucketKey) => {
  const now = Date.now();

  if (inFlightBuckets.has(bucketKey)) {
    return false;
  }

  const lastForBucket = lastBucketCallAt.get(bucketKey) || 0;
  if (now - lastForBucket < BUCKET_COOLDOWN_MS) {
    return false;
  }

  while (recentCallTimestamps.length > 0 && now - recentCallTimestamps[0] > 60 * 1000) {
    recentCallTimestamps.shift();
  }

  if (recentCallTimestamps.length >= GLOBAL_MAX_CALLS_PER_MIN) {
    return false;
  }

  const lastGlobal = recentCallTimestamps[recentCallTimestamps.length - 1] || 0;
  if (now - lastGlobal < GLOBAL_MIN_INTERVAL_MS) {
    return false;
  }

  return true;
};

/**
 * Generates `count` unique MCQs for (round, topic, difficulty) using Google Gemini,
 * validates each item, deduplicates via questionHash, and saves valid ones with source="ai".
 *
 * Options:
 * - bypassRateLimit (boolean): skip in-memory cooldowns (used by CLI scripts)
 * - returnDebug (boolean): returns { questions, rawText, validated } instead of just array
 * - throwOnError (boolean): rethrows errors instead of returning empty fallback
 */
export const generateQuestions = async (
  round,
  topic,
  difficulty = 'medium',
  count = 10,
  options = {}
) => {
  const {
    bypassRateLimit = false,
    returnDebug = false,
    throwOnError = false,
  } = options;

  const normalizedRound = String(round || '').trim().toLowerCase();
  const normalizedTopic = String(topic || '').trim();
  const normalizedDiff = VALID_DIFFICULTIES.includes(
    String(difficulty || '').trim().toLowerCase()
  )
    ? String(difficulty).trim().toLowerCase()
    : 'medium';
  const safeCount = Math.max(1, Math.min(20, Number(count) || 10));

  if (!VALID_ROUNDS.includes(normalizedRound) || !normalizedTopic) {
    const paramErr = new Error(
      `Invalid parameters: round=${round}, topic=${topic}`
    );
    console.error(`[AI QuestionGenerator] ${paramErr.message}`);
    recordGenerationError('params', paramErr);
    if (throwOnError) throw paramErr;
    return returnDebug ? { questions: [], rawText: '', validated: [] } : [];
  }

  const bucketKey = `${normalizedRound}:${normalizedTopic.toLowerCase()}:${normalizedDiff}`;
  if (!bypassRateLimit && !canCallGenerator(bucketKey)) {
    return returnDebug ? { questions: [], rawText: '', validated: [] } : [];
  }

  try {
    dotenv.config({ override: true });
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    const model = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      const keyErr = new Error(
        'GEMINI_API_KEY is missing or still set to placeholder in server/.env'
      );
      console.error(`[AI QuestionGenerator] ${keyErr.message}`);
      recordGenerationError(bucketKey, keyErr);
      if (throwOnError) throw keyErr;
      return returnDebug ? { questions: [], rawText: '', validated: [] } : [];
    }

    inFlightBuckets.add(bucketKey);
    const now = Date.now();
    lastBucketCallAt.set(bucketKey, now);
    recentCallTimestamps.push(now);

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `Generate exactly ${safeCount} unique campus-placement multiple-choice questions for:
- Round: ${normalizedRound}
- Topic: ${normalizedTopic}
- Difficulty: ${normalizedDiff}

Double-check every calculation and answer BEFORE outputting JSON so the answer and explanation are 100% consistent with no self-corrections.
Return ONLY a valid JSON array (no markdown fences, no commentary).
Each item in the JSON array MUST have these exact keys:
- "question": clear, unambiguous question string
- "options": array of EXACTLY 4 distinct option strings
- "answer": string that EXACTLY matches one of the 4 strings in "options"
- "explanation": concise non-empty explanation of why the answer is correct
- "topic": "${normalizedTopic}"
- "difficulty": "${normalizedDiff}"`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const rawText = response?.text || '';
    const cleanedJson = stripJsonFences(rawText);

    let parsed;
    try {
      parsed = JSON.parse(cleanedJson);
    } catch (parseErr) {
      const msg = `Failed to parse Gemini JSON for ${bucketKey}: ${parseErr.message}`;
      console.error(`[AI QuestionGenerator] ${msg}`);
      recordGenerationError(bucketKey, msg);
      if (throwOnError) throw new Error(`${msg}\nRaw response:\n${rawText}`);
      return returnDebug ? { questions: [], rawText, validated: [] } : [];
    }

    const rawItems = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
        ? parsed.questions
        : [];

    if (rawItems.length === 0) {
      const msg = `Empty JSON array returned for ${bucketKey}`;
      console.warn(`[AI QuestionGenerator] ${msg}`);
      recordGenerationError(bucketKey, msg);
      if (throwOnError) throw new Error(msg);
      return returnDebug ? { questions: [], rawText, validated: [] } : [];
    }

    // Validate & deduplicate within batch
    const batchHashSet = new Set();
    const candidates = [];

    for (const item of rawItems) {
      const validDoc = validateGeneratedQuestion(
        item,
        normalizedRound,
        normalizedTopic,
        normalizedDiff
      );
      if (!validDoc) continue;
      if (batchHashSet.has(validDoc.questionHash)) continue;

      batchHashSet.add(validDoc.questionHash);
      candidates.push(validDoc);
    }

    if (candidates.length === 0) {
      const msg = `All ${rawItems.length} generated items failed validation for ${bucketKey}`;
      console.warn(`[AI QuestionGenerator] ${msg}`);
      recordGenerationError(bucketKey, msg);
      if (throwOnError) throw new Error(msg);
      return returnDebug ? { questions: [], rawText, validated: [] } : [];
    }

    // Deduplicate against existing MongoDB questions
    const hashes = candidates.map((c) => c.questionHash);
    const existing = await Question.find({ questionHash: { $in: hashes } })
      .select('questionHash')
      .lean();
    const existingSet = new Set(existing.map((e) => e.questionHash));

    const toInsert = candidates.filter((c) => !existingSet.has(c.questionHash));
    if (toInsert.length === 0) {
      console.info(
        `[AI QuestionGenerator] All ${candidates.length} validated questions already exist in DB for ${bucketKey}`
      );
      return returnDebug
        ? { questions: [], rawText, validated: candidates }
        : [];
    }

    try {
      const inserted = await Question.insertMany(toInsert, { ordered: false });
      console.log(
        `[AI QuestionGenerator] Saved ${inserted.length} new AI questions for ${bucketKey}`
      );
      return returnDebug
        ? { questions: inserted, rawText, validated: candidates }
        : inserted;
    } catch (insertErr) {
      if (insertErr?.insertedDocs?.length > 0) {
        console.log(
          `[AI QuestionGenerator] Saved ${insertErr.insertedDocs.length} AI questions (skipped duplicates) for ${bucketKey}`
        );
        return returnDebug
          ? { questions: insertErr.insertedDocs, rawText, validated: candidates }
          : insertErr.insertedDocs;
      }
      console.error(
        `[AI QuestionGenerator] DB insert error for ${bucketKey}:`,
        insertErr.message
      );
      recordGenerationError(bucketKey, insertErr);
      if (throwOnError) throw insertErr;
      return returnDebug
        ? { questions: [], rawText, validated: candidates }
        : [];
    }
  } catch (err) {
    console.error(
      `[AI QuestionGenerator] Error generating questions for ${bucketKey}:`,
      err?.status || err?.code || '',
      err?.message || err
    );
    recordGenerationError(bucketKey, err);
    if (throwOnError) throw err;
    return returnDebug ? { questions: [], rawText: '', validated: [] } : [];
  } finally {
    inFlightBuckets.delete(bucketKey);
  }
};

const scheduleBackgroundTask = (promise) => {
  const safePromise = Promise.resolve(promise).catch((err) => {
    console.error('[AI QuestionGenerator] Background task failed:', err?.message || err);
  });

  if (process.env.VERCEL) {
    waitUntil(safePromise);
  }
  return safePromise;
};

/**
 * Checks unseen AI question count (source="ai") for (round, topic, difficulty).
 * When unseen AI count drops below 8, triggers a background batch of 10
 * wrapped with Vercel waitUntil (and local non-blocking fallback when VERCEL is unset).
 */
export const replenishIfLowUnseen = async ({
  round,
  topic,
  difficulty = 'medium',
  seenIds = [],
}) => {
  try {
    const query = {
      round,
      topic,
      difficulty,
      source: 'ai',
    };
    if (Array.isArray(seenIds) && seenIds.length > 0) {
      query._id = { $nin: seenIds };
    }

    const unseenAiCount = await Question.countDocuments(query);
    if (unseenAiCount < AI_REPLENISH_THRESHOLD) {
      scheduleBackgroundTask(
        generateQuestions(round, topic, difficulty, 10).catch((bgErr) => {
          console.error(
            `[AI QuestionGenerator] Background generation error for ${round}/${topic}/${difficulty}:`,
            bgErr?.message || bgErr
          );
          recordGenerationError(`${round}/${topic}/${difficulty}`, bgErr);
        })
      );
    }
  } catch (err) {
    console.error(
      '[AI QuestionGenerator] Unseen AI count check failed:',
      err?.message || err
    );
    recordGenerationError('unseen-check', err);
  }
};
