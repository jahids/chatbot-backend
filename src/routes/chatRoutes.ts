import { Router } from 'express';
import { createSession, postMessage } from '../controllers/chatController';

export const chatRouter = Router();

chatRouter.post('/session', createSession);
chatRouter.post('/message', postMessage);


