import dotenv from 'dotenv';
dotenv.config();

import http from 'http';
import { app } from './app';
import { connectMongo } from './setup/mongoose';

const port = Number(process.env.PORT || 4000);

async function start() {
  await connectMongo();
  const server = http.createServer(app);
  server.listen(port, () => {
    // Minimal startup log
    console.log(`Server listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});


