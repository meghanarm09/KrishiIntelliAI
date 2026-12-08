import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

export const getContacts = async (req, res, next) => {
  try {
    const contacts = await User.find({ _id: { $ne: req.user._id } })
      .select('name role location.district location.state')
      .sort({ name: 1 })
      .limit(100);

    res.status(200).json({ success: true, count: contacts.length, contacts });
  } catch (error) {
    next(error);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'name email role phone')
      .populate('crop', 'name quantity unit expectedPricePerUnit imageUrl')
      .populate('offer')
      .sort({ updatedAt: -1 });

    const unreadCounts = await Message.aggregate([
      {
        $match: {
          conversation: { $in: conversations.map((conversation) => conversation._id) },
          sender: { $ne: req.user._id },
          read: false,
        },
      },
      { $group: { _id: '$conversation', count: { $sum: 1 } } },
    ]);
    const unreadByConversation = new Map(
      unreadCounts.map(({ _id, count }) => [_id.toString(), count])
    );
    const conversationsWithUnread = conversations.map((conversation) => ({
      ...conversation.toObject(),
      unreadCount: unreadByConversation.get(conversation._id.toString()) || 0,
    }));

    res.status(200).json({
      success: true,
      count: conversations.length,
      conversations: conversationsWithUnread,
    });
  } catch (error) {
    next(error);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found or access denied' });
    }

    const messages = await Message.find({ conversation: conversationId })
      .populate('sender', 'name role')
      .sort({ createdAt: 1 });

    // Mark unread messages as read
    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user._id }, read: false },
      { read: true }
    );

    res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;

    if (typeof text !== 'string' || text.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty' });
    }
    if (text.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Messages cannot exceed 2,000 characters' });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text: text.trim(),
    });

    conversation.lastMessage = {
      text: text.trim(),
      sender: req.user._id,
      createdAt: new Date(),
    };
    await conversation.save();

    const populatedMessage = await Message.findById(message._id).populate('sender', 'name role');

    res.status(201).json({
      success: true,
      message: populatedMessage,
    });
  } catch (error) {
    next(error);
  }
};

export const startConversation = async (req, res, next) => {
  try {
    const { recipientId, cropId, offerId, initialMessage } = req.body;

    if (!recipientId || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({ success: false, message: 'Recipient ID is required' });
    }
    if (recipientId.toString() === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot start a conversation with yourself' });
    }

    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ success: false, message: 'Recipient not found' });
    }

    // Check if an existing conversation exists between these 2 users for this crop
    let query = {
      participants: { $all: [req.user._id, recipientId] },
      $expr: { $eq: [{ $size: '$participants' }, 2] },
    };
    if (cropId) query.crop = cropId;

    let conversation = await Conversation.findOne(query);

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user._id, recipientId],
        crop: cropId || null,
        offer: offerId || null,
        lastMessage: {
          text: initialMessage || 'Conversation started',
          sender: req.user._id,
          createdAt: new Date(),
        },
      });

      if (initialMessage) {
        await Message.create({
          conversation: conversation._id,
          sender: req.user._id,
          text: initialMessage,
        });
      }
    }

    const populated = await Conversation.findById(conversation._id)
      .populate('participants', 'name email role phone')
      .populate('crop', 'name quantity unit expectedPricePerUnit imageUrl')
      .populate('offer');

    res.status(200).json({
      success: true,
      conversation: populated,
    });
  } catch (error) {
    next(error);
  }
};
