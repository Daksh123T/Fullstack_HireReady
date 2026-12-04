import crypto from 'node:crypto';
import mongoose from 'mongoose';

export const computeQuestionHash = (round, questionText) => {
  const normalized = `${String(round || '').trim().toLowerCase()}::${String(
    questionText || ''
  )
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()}`;
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

const questionSchema = new mongoose.Schema(
  {
    round: {
      type: String,
      required: true,
      enum: ['aptitude', 'technical'],
      lowercase: true,
      trim: true,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium',
      lowercase: true,
      trim: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4,
        message: 'Exactly 4 options are required',
      },
    },
    answer: {
      type: String,
      required: true,
      trim: true,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    source: {
      type: String,
      enum: ['seed', 'ai'],
      default: 'seed',
      lowercase: true,
      trim: true,
    },
    questionHash: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
  },
  { timestamps: true }
);

questionSchema.pre('validate', function assignHash(next) {
  if (!this.questionHash && this.question) {
    this.questionHash = computeQuestionHash(this.round, this.question);
  }
  next();
});

const Question = mongoose.model('Question', questionSchema);

export default Question;
