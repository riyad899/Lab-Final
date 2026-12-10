import app from './app.js';
import { envVars } from './config/env.js';
import { connectDB } from './lib/db.js';

async function connectWithRetry(retries = 3, delayMs = 2000) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await connectDB();
    } catch (err) {
      if (attempt === retries) throw err;
      console.warn(`MongoDB connection attempt ${attempt} failed (${err.message}). Retrying in ${delayMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function bootstrap() {
  try {
    await connectWithRetry();
    app.listen(envVars.PORT, () => {
      console.log(`Server listening on http://localhost:${envVars.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

bootstrap();
