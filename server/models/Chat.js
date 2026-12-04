import mongoose from 'mongoose';

const chatSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  reply: {
    type: String,
    required: true,
  },
  page: {
    type: String,
    default: 'selection',
  },
  roundInProgress: {
    type: Boolean,
    default: false,
  },
  source: {
    type: String,
    enum: ['ai', 'fallback', 'guard'],
    default: 'ai',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Chat = mongoose.model('Chat', chatSchema);
export default Chat;
