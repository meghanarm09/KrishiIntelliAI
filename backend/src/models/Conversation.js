import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  participants: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }
  ],
  crop: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Crop',
  },
  offer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
  },
  lastMessage: {
    text: { type: String, default: '' },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now },
  },
}, {
  timestamps: true,
});

conversationSchema.index({ participants: 1 });

export default mongoose.model('Conversation', conversationSchema);
