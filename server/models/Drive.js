import mongoose from 'mongoose';

const roundResultSchema = new mongoose.Schema(
  {
    score: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    topicScores: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const hrSpeechSchema = new mongoose.Schema(
  {
    durationSec: { type: Number, default: 0 },
    wpm: { type: Number, default: 0 },
    fillerCount: { type: Number, default: 0 },
    fillerWords: { type: [String], default: [] },
    pauseCount: { type: Number, default: 0 },
    usedVoice: { type: Boolean, default: false },
    deliveryScore: { type: Number, min: 0, max: 10, default: null },
    breakdown: {
      pace: { type: Number, default: null },
      fillers: { type: Number, default: null },
      pauses: { type: Number, default: null },
    },
    tips: { type: [String], default: [] },
  },
  { _id: false }
);

const hrResultSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      default: '',
    },
    score: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    contentScore: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },
    feedback: {
      type: [
        {
          criterion: String,
          score: Number,
          maxScore: Number,
          comment: String,
        },
      ],
      default: [],
    },
    speech: {
      type: hrSpeechSchema,
      default: () => ({}),
    },
  },
  { _id: false }
);

const driveSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  aptitude: {
    type: roundResultSchema,
    default: () => ({}),
  },
  technical: {
    type: roundResultSchema,
    default: () => ({}),
  },
  hr: {
    type: hrResultSchema,
    default: () => ({}),
  },
  probability: {
    type: Number,
    min: 0,
    max: 100,
    default: null,
  },
  verdict: {
    type: String,
    enum: ['Highly Likely', 'Moderate', 'Needs Improvement', null],
    default: null,
  },
  weakAreas: {
    type: [
      {
        area: String,
        score: String,
        suggestion: String,
      },
    ],
    default: [],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Drive = mongoose.model('Drive', driveSchema);

export default Drive;
