import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { envVars } from './config/env.js';
import { globalErrorHandler } from './middleware/globalErrorHandler.js';
import { notFound } from './middleware/notFound.js';
import router from './routes/index.js';

const app = express();

app.use(
  cors({
    origin: envVars.CLIENT_URL,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ success: true, message: 'Server is running!' });
});

app.get('/api/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/v1', router);

app.use(notFound);
app.use(globalErrorHandler);

export default app;
