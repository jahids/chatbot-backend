import express from 'express';
import cors from 'cors';
import { json, urlencoded } from 'express';
import { chatRouter } from './routes/chatRoutes';
import { errorHandler } from './middleware/errorHandler';

export const app = express();

app.use(cors());
app.use(json({ limit: '1mb' }));
app.use(urlencoded({ extended: true }));

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/chat', chatRouter);

app.use(errorHandler);


