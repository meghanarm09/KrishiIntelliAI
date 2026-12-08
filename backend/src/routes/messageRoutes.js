import express from 'express';
import {
  getContacts,
  getConversations,
  getMessages,
  sendMessage,
  startConversation,
} from '../controllers/messageController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.use(protect);

router.get('/contacts', getContacts);
router.get('/conversations', getConversations);
router.post('/conversations', startConversation);
router.get('/conversations/:conversationId', getMessages);
router.post('/conversations/:conversationId', sendMessage);

export default router;
