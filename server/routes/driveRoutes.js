import express from 'express';
import mongoose from 'mongoose';
import Drive from '../models/Drive.js';
import Question from '../models/Question.js';
import {
  computeFinalDriveEvaluation,
  scoreHrResponse,
  scoreMcqRound,
} from '../utils/scoring.js';
import { transcribeAudioBase64 } from '../services/speechTranscriber.js';

const router = express.Router();

const ALLOWED_SUBMIT_ROUNDS = ['aptitude', 'technical', 'hr'];

// POST /api/drive/submit/:round
router.post('/submit/:round', async (req, res, next) => {
  try {
    const round = String(req.params.round || '').toLowerCase();
    if (!ALLOWED_SUBMIT_ROUNDS.includes(round)) {
      return res.status(400).json({
        message: 'Invalid round. Must be "aptitude", "technical", or "hr".',
      });
    }

    const { driveId, answers, questionIds, text, responseText, speechStats } =
      req.body || {};

    let drive;
    if (driveId) {
      if (!mongoose.Types.ObjectId.isValid(driveId)) {
        return res.status(400).json({ message: 'Invalid driveId' });
      }
      drive = await Drive.findOne({ _id: driveId, userId: req.user.id });
      if (!drive) {
        return res.status(404).json({ message: 'Drive not found' });
      }
    } else {
      drive = new Drive({ userId: req.user.id });
    }

    let roundPayload;

    if (round === 'aptitude' || round === 'technical') {
      let questionQuery = { round };
      if (Array.isArray(questionIds) && questionIds.length > 0) {
        const validIds = questionIds.filter((id) =>
          mongoose.Types.ObjectId.isValid(id)
        );
        if (validIds.length > 0) {
          questionQuery = { _id: { $in: validIds }, round };
        }
      }

      const questions = await Question.find(questionQuery).lean();
      if (questions.length === 0) {
        return res.status(404).json({
          message: `No questions found for ${round}. Run the seed script first.`,
        });
      }

      const scored = scoreMcqRound(questions, answers);
      drive[round] = {
        score: scored.score,
        topicScores: scored.topicScores,
      };
      roundPayload = scored;
    } else {
      const hrText = text ?? responseText ?? '';
      if (!String(hrText).trim()) {
        return res.status(400).json({ message: 'HR response text is required' });
      }

      const scoredHr = scoreHrResponse(hrText, speechStats);
      drive.hr = {
        text: scoredHr.text,
        score: scoredHr.score,
        contentScore: scoredHr.contentScore,
        feedback: scoredHr.feedback,
        speech: scoredHr.speech,
      };
      roundPayload = scoredHr;
    }

    const evaluation = computeFinalDriveEvaluation(drive);
    drive.probability = evaluation.probability;
    drive.verdict = evaluation.verdict;
    drive.weakAreas = evaluation.weakAreas;

    await drive.save();

    return res.json({
      driveId: drive._id,
      round,
      result: roundPayload,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/drive/transcribe (fallback audio transcription via Gemini)
router.post('/transcribe', async (req, res, next) => {
  try {
    const { audioBase64, mimeType } = req.body || {};
    if (!audioBase64) {
      return res.status(400).json({ message: 'Audio payload is required' });
    }

    const result = await transcribeAudioBase64({ audioBase64, mimeType });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

// GET /api/drive/result/:driveId
router.get('/result/:driveId', async (req, res, next) => {
  try {
    const { driveId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(driveId)) {
      return res.status(400).json({ message: 'Invalid driveId' });
    }

    const drive = await Drive.findOne({ _id: driveId, userId: req.user.id });
    if (!drive) {
      return res.status(404).json({ message: 'Drive not found' });
    }

    const evaluation = computeFinalDriveEvaluation(drive);
    drive.probability = evaluation.probability;
    drive.verdict = evaluation.verdict;
    drive.weakAreas = evaluation.weakAreas;
    await drive.save();

    return res.json({
      driveId: drive._id,
      aptitude: drive.aptitude,
      technical: drive.technical,
      hr: drive.hr,
      probability: drive.probability,
      verdict: drive.verdict,
      weakAreas: drive.weakAreas,
      roundPercentages: evaluation.roundPercentages,
      createdAt: drive.createdAt,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/drive/history
router.get('/history', async (req, res, next) => {
  try {
    const drives = await Drive.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    const formattedDrives = drives.map((drive) => {
      const evaluation = computeFinalDriveEvaluation(drive);
      const probability = drive.probability ?? evaluation.probability;
      const verdict = drive.verdict ?? evaluation.verdict;
      const aptitudeScore = drive.aptitude?.score ?? 0;
      const technicalScore = drive.technical?.score ?? 0;
      const hrOutOf10 = drive.hr?.score ?? 0;
      const hrPercent = Math.round((hrOutOf10 / 10) * 100);

      return {
        _id: drive._id,
        driveId: drive._id,
        probability,
        verdict,
        roundScores: {
          aptitude: aptitudeScore,
          technical: technicalScore,
          hr: hrPercent,
          hrOutOf10,
        },
        aptitude: drive.aptitude,
        technical: drive.technical,
        hr: drive.hr,
        weakAreas: drive.weakAreas?.length ? drive.weakAreas : evaluation.weakAreas,
        createdAt: drive.createdAt,
      };
    });

    return res.json({
      count: formattedDrives.length,
      drives: formattedDrives,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
