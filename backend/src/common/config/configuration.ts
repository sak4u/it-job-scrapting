export interface AppConfig {
  nodeEnv: string;
  port: number;
  mongoUri: string;
  corsOrigins: string[];
  jwtSecret: string;
  jwtExpiresIn: string;
  adminUsername: string;
  adminPassword: string;
  ingestionApiKey: string;
  dataEngineUrl: string;
  dataEngineApiKey: string;
}

const splitList = (value: string | undefined, fallback: string[]): string[] => {
  const items = (value || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  return items.length ? items : fallback;
};

export default (): AppConfig => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || process.env.BACKEND_PORT || '3000', 10),
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/jmit',
  corsOrigins: splitList(process.env.CORS_ORIGINS, ['http://localhost:5173', 'http://localhost:8080']),
  jwtSecret: process.env.JWT_SECRET || 'dev-only-jwt-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin-change-me',
  ingestionApiKey: process.env.INGESTION_API_KEY || 'change-me-ingestion-key',
  dataEngineUrl: (process.env.DATA_ENGINE_URL || 'http://localhost:8000').replace(/\/+$/, ''),
  dataEngineApiKey: process.env.DATA_ENGINE_API_KEY || 'change-me-engine-key',
});
