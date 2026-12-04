import express from 'express';
import multer from 'multer';
import { transcribeAudioBase64 } from '../services/speechTranscriber.js';

const router = express.Router();

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 10;
const ACCEPTED_WAV_MIMES = new Set(['audio/wav', 'audio/wave', 'audio/x-wav']);

const userTranscribeTimestamps = new Map();

const isRateLimited = (userId) => {
  const now = Date.now();
  const existing = userTranscribeTimestamps.get(userId) || [];
  const active = existing.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    userTranscribeTimestamps.set(userId, active);
    return true;
  }

  active.push(now);
  userTranscribeTimestamps.set(userId, active);
  return false;
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: (_req, file, cb) => {
    const mime = String(file?.mimetype || '').toLowerCase().split(';')[0].trim();
    if (!ACCEPTED_WAV_MIMES.has(mime)) {
      const err = new Error('Only audio/wav files are accepted.');
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

const handleAudioUpload = (req, res, next) => {
  upload.single('audio')(req, res, (err) => {
    if (!err) return next();

    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        message: 'Recorded audio exceeds the 10 MB size limit.',
      });
    }

    return res.status(err.statusCode || 400).json({
      message: err.message || 'Invalid audio upload.',
    });
  });
};

// POST /api/speech/transcribe (protected by JWT protect middleware)
router.post('/transcribe', (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (isRateLimited(userId)) {
      return res.status(429).json({
        message: 'Too many transcription requests (limit 10 per minute). Please wait a moment.',
      });
    }

    return handleAudioUpload(req, res, async () => {
      try {
        if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
          return res.status(400).json({
            message: 'Audio file is required (field name "audio", audio/wav).',
          });
        }

        const audioBase64 = req.file.buffer.toString('base64');
        const result = await transcribeAudioBase64({
          audioBase64,
          mimeType: 'audio/wav',
        });

        if (result.error) {
          return res.status(502).json({
            message:
              'Could not transcribe the recording right now. Please try again or type your response.',
          });
        }

        return res.json({ transcript: result.transcript || '' });
      } catch (innerErr) {
        console.error('[SpeechRoute] Transcription error:', innerErr);
        return res.status(500).json({
          message: 'Speech transcription failed on the server. Please try again.',
        });
      }
    });
  } catch (err) {
    console.error('[SpeechRoute] Unexpected error:', err);
    return next(err);
  }
});

export default router;
