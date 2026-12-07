import app from './app.js';
import { envVars } from './config/env.js';
import { connectDB } from './lib/db.js';

async function bootstrap() {
  try {
    await connectDB();
    app.listen(envVars.PORT, () => {
      console.log(`Server listening on http://localhost:${envVars.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

bootstrap();
