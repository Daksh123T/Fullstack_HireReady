import express from 'express';
import { waitUntil } from '@vercel/functions';
import Question from '../models/Question.js';
import User from '../models/User.js';
import {
  getAiStatusMeta,
  replenishIfLowUnseen,
} from '../services/questionGenerator.js';

const runBackground = (promise) => {
  const safe = Promise.resolve(promise).catch((err) => {
    console.error('[Questions] Background task error:', err?.message || err);
  });
  if (process.env.VERCEL) {
    waitUntil(safe);
  }
  return safe;
};

const router = express.Router();

const ALLOWED_ROUNDS = ['aptitude', 'technical'];
const DEFAULT_TOPICS_BY_ROUND = {
  aptitude: ['Quantitative', 'Logical', 'Verbal'],
  technical: ['DBMS', 'OS', 'DSA', 'OOP'],
};
const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'];
const DEFAULT_ROUND_SIZE = 30;

// GET /api/questions/ai-status (protected debug endpoint)
router.get('/ai-status', async (_req, res, next) => {
  try {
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
    ]);

    const bucketMap = new Map();

    // Seed expected combinations so zero-count gaps are visible
    for (const round of ALLOWED_ROUNDS) {
      for (const topic of DEFAULT_TOPICS_BY_ROUND[round]) {
        for (const difficulty of VALID_DIFFICULTIES) {
          const key = `${round}|${topic}|${difficulty}`;
          bucketMap.set(key, {
            round,
            topic,
            difficulty,
            ai: 0,
            seed: 0,
          });
        }
      }
    }

    let totalAi = 0;
    let totalSeed = 0;

    for (const row of counts) {
      const round = row._id.round || 'unknown';
      const topic = row._id.topic || 'unknown';
      const difficulty = row._id.difficulty || 'medium';
      const source = row._id.source === 'ai' ? 'ai' : 'seed';
      const key = `${round}|${topic}|${difficulty}`;

      if (!bucketMap.has(key)) {
        bucketMap.set(key, { round, topic, difficulty, ai: 0, seed: 0 });
      }
      const entry = bucketMap.get(key);
      entry[source] += row.count;

      if (source === 'ai') totalAi += row.count;
      else totalSeed += row.count;
    }

    const meta = getAiStatusMeta();

    return res.json({
      apiKeyPresent: meta.apiKeyPresent,
      model: meta.model,
      lastError: meta.lastError,
      summary: {
        totalAi,
        totalSeed,
        total: totalAi + totalSeed,
      },
      breakdown: Array.from(bucketMap.values()),
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/questions/next-question (serves unseen AI questions first, falls back to seed)
router.get('/next-question', async (req, res, next) => {
  try {
    const round = String(req.query.round || 'aptitude').trim().toLowerCase();
    if (!ALLOWED_ROUNDS.includes(round)) {
      return res.status(400).json({
        message: 'Invalid round. Must be "aptitude" or "technical".',
      });
    }

    const topicFilter = req.query.topic ? String(req.query.topic).trim() : null;
    const rawDiff = req.query.difficulty
      ? String(req.query.difficulty).trim().toLowerCase()
      : 'medium';
    const difficulty = VALID_DIFFICULTIES.includes(rawDiff) ? rawDiff : 'medium';

    const userDoc = await User.findById(req.user.id)
      .select('seenQuestions')
      .lean();
    const seenIds = userDoc?.seenQuestions || [];

    const baseQuery = { round, difficulty };
    if (topicFilter) baseQuery.topic = topicFilter;

    // 1. Prefer unseen AI questions
    const unseenAiQuery = { ...baseQuery, source: 'ai' };
    if (seenIds.length > 0) unseenAiQuery._id = { $nin: seenIds };

    let chosen = await Question.findOne(unseenAiQuery)
      .select('-answer -explanation')
      .lean();

    // 2. Fallback to unseen seeded question when no unseen AI question exists
    if (!chosen) {
      const unseenSeedQuery = { ...baseQuery, source: { $ne: 'ai' } };
      if (seenIds.length > 0) unseenSeedQuery._id = { $nin: seenIds };

      chosen = await Question.findOne(unseenSeedQuery)
        .select('-answer -explanation')
        .lean();
    }

    // 3. Fallback to any seen AI then any seen seeded question if unseen pool exhausted
    if (!chosen) {
      chosen = await Question.findOne({ ...baseQuery, source: 'ai' })
        .select('-answer -explanation')
        .lean();
    }
    if (!chosen) {
      chosen = await Question.findOne(baseQuery)
        .select('-answer -explanation')
        .lean();
    }

    if (!chosen) {
      return res.status(404).json({
        message: `No questions available for ${round} (${topicFilter || 'any'} / ${difficulty}).`,
      });
    }

    runBackground(
      User.updateOne(
        { _id: req.user.id },
        { $addToSet: { seenQuestions: chosen._id } }
      ).catch((err) => {
        console.error('[Questions] Failed to update seenQuestions:', err.message);
      })
    );

    const updatedSeenIds = [...seenIds, chosen._id];
    const refillTopic = topicFilter || chosen.topic;
    if (refillTopic) {
      runBackground(
        replenishIfLowUnseen({
          round,
          topic: refillTopic,
          difficulty,
          seenIds: updatedSeenIds,
        })
      );
    }

    return res.json({ question: chosen });
  } catch (err) {
    return next(err);
  }
});

// GET /api/questions/:round (prefers unseen AI questions first, falls back to seed)
router.get('/:round', async (req, res, next) => {
  try {
    const round = String(req.params.round || '').toLowerCase();

    if (!ALLOWED_ROUNDS.includes(round)) {
      return res.status(400).json({
        message: 'Invalid round. Must be "aptitude" or "technical".',
      });
    }

    const topicFilter = req.query.topic ? String(req.query.topic).trim() : null;
    const difficultyFilter = req.query.difficulty
      ? String(req.query.difficulty).trim().toLowerCase()
      : null;
    const targetLimit = Math.max(
      1,
      Math.min(50, Number(req.query.limit) || DEFAULT_ROUND_SIZE)
    );

    const userDoc = await User.findById(req.user.id)
      .select('seenQuestions')
      .lean();
    const seenIds = userDoc?.seenQuestions || [];

    const baseQuery = { round };
    if (topicFilter) baseQuery.topic = topicFilter;
    if (difficultyFilter) baseQuery.difficulty = difficultyFilter;

    // 1. Prioritize unseen AI questions first
    const unseenAiQuery = { ...baseQuery, source: 'ai' };
    if (seenIds.length > 0) unseenAiQuery._id = { $nin: seenIds };

    const unseenAiQuestions = await Question.find(unseenAiQuery)
      .select('-answer -explanation')
      .limit(targetLimit)
      .lean();

    let selectedQuestions = [...unseenAiQuestions];

    // 2. Fill remaining slots with unseen seeded questions
    if (selectedQuestions.length < targetLimit) {
      const needed = targetLimit - selectedQuestions.length;
      const unseenSeedQuery = { ...baseQuery, source: { $ne: 'ai' } };
      if (seenIds.length > 0) unseenSeedQuery._id = { $nin: seenIds };

      const unseenSeedQuestions = await Question.find(unseenSeedQuery)
        .select('-answer -explanation')
        .limit(needed)
        .lean();

      selectedQuestions = [...selectedQuestions, ...unseenSeedQuestions];
    }

    // 3. Fall back to previously seen AI, then seen seeded questions if unseen pool is smaller than targetLimit
    if (selectedQuestions.length < targetLimit && seenIds.length > 0) {
      const needed = targetLimit - selectedQuestions.length;
      const seenAiFallback = await Question.find({
        ...baseQuery,
        source: 'ai',
        _id: { $in: seenIds },
      })
        .select('-answer -explanation')
        .limit(needed)
        .lean();

      selectedQuestions = [...selectedQuestions, ...seenAiFallback];
    }

    if (selectedQuestions.length < targetLimit && seenIds.length > 0) {
      const needed = targetLimit - selectedQuestions.length;
      const seenSeedFallback = await Question.find({
        ...baseQuery,
        source: { $ne: 'ai' },
        _id: { $in: seenIds },
      })
        .select('-answer -explanation')
        .limit(needed)
        .lean();

      selectedQuestions = [...selectedQuestions, ...seenSeedFallback];
    }

    const returnedIds = selectedQuestions.map((q) => q._id);

    // Record served questions as seen for this user without blocking response
    if (returnedIds.length > 0) {
      runBackground(
        User.updateOne(
          { _id: req.user.id },
          { $addToSet: { seenQuestions: { $each: returnedIds } } }
        ).catch((err) => {
          console.error('[Questions] Failed to update seenQuestions:', err.message);
        })
      );
    }

    // Background refill when unseen AI pool (source="ai") drops below 8
    const updatedSeenIds = [...seenIds, ...returnedIds];
    const checkDifficulty = difficultyFilter || 'medium';
    const topicsToCheck = topicFilter
      ? [topicFilter]
      : DEFAULT_TOPICS_BY_ROUND[round] || [];

    topicsToCheck.forEach((t) => {
      runBackground(
        replenishIfLowUnseen({
          round,
          topic: t,
          difficulty: checkDifficulty,
          seenIds: updatedSeenIds,
        })
      );
    });

    return res.json({
      round,
      count: selectedQuestions.length,
      questions: selectedQuestions,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
