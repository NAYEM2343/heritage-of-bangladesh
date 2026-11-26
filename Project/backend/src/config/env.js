import dotenv from 'dotenv';

dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  appName: process.env.APP_NAME || 'Heritage of Bangladesh API',
  apiVersion: process.env.API_VERSION || 'v1',
};

export default env;
