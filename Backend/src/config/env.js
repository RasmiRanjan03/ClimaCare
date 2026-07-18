import dotenv from 'dotenv';
dotenv.config();
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().default('5000'),
  MONGO_URI: z.string().optional(),
  MONGODB_URI: z.string().optional(),
  JWT_SECRET: z.string({ required_error: 'JWT_SECRET is required' }),
  GEMINI_API_KEY: z.string({ required_error: 'GEMINI_API_KEY is required' }),
  CORS_ORIGIN: z.string().optional(),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development')
}).refine(data => data.MONGO_URI || data.MONGODB_URI, {
  message: "Either MONGO_URI or MONGODB_URI must be provided",
  path: ["MONGO_URI"]
});

let parsedEnv = {};

try {
  parsedEnv = envSchema.parse(process.env);
} catch (error) {
  console.error('❌ FATAL: Startup validation failed. Missing required environment variables:');
  if (error.errors && Array.isArray(error.errors)) {
    error.errors.forEach(err => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
  } else {
    console.error(error);
  }
  process.exit(1);
}

const mongoUri = parsedEnv.MONGO_URI || parsedEnv.MONGODB_URI;

export default {
  ...process.env,
  ...parsedEnv,
  MONGO_URI: mongoUri,
  MONGODB_URI: mongoUri,
  CORS_ORIGIN: parsedEnv.CORS_ORIGIN || 'http://localhost:8080'
};
