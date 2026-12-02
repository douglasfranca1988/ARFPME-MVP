import * as Joi from 'joi';

export const validationSchema = Joi.object({
  // Application
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  API_PREFIX: Joi.string().default('api/v1'),
  BACKEND_PORT: Joi.number().port().default(3000),
  FRONTEND_PORT: Joi.number().port().default(5173),
  FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
  ENABLE_SWAGGER: Joi.boolean().default(true),
  ENABLE_BULL_BOARD: Joi.boolean().default(true),
  ENABLE_MOCK_GATEWAY: Joi.boolean().default(true),

  // Database
  DATABASE_URL: Joi.string().uri().required(),
  POSTGRES_HOST: Joi.string().default('localhost'),
  POSTGRES_PORT: Joi.number().port().default(5432),
  POSTGRES_USER: Joi.string().default('arfpme'),
  POSTGRES_PASSWORD: Joi.string().default('arfpme123'),
  POSTGRES_DB: Joi.string().default('arfpme'),
  DATABASE_SSL: Joi.boolean().default(false),
  DATABASE_POOL_SIZE: Joi.number().min(1).max(100).default(10),

  // Redis
  REDIS_URL: Joi.string().uri().default('redis://localhost:6379'),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').optional(),
  REDIS_DB: Joi.number().min(0).max(15).default(0),
  REDIS_TLS: Joi.boolean().default(false),

  // JWT
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().default('15m'),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_EXPIRES_IN: Joi.string().default('7d'),

  // MinIO / S3
  MINIO_ENDPOINT: Joi.string().default('localhost:9000'),
  MINIO_ACCESS_KEY: Joi.string().default('minioadmin'),
  MINIO_SECRET_KEY: Joi.string().default('minioadmin123'),
  MINIO_BUCKET: Joi.string().default('arfpme'),
  MINIO_USE_SSL: Joi.boolean().default(false),
  AWS_REGION: Joi.string().default('us-east-1'),

  // Email
  MAIL_HOST: Joi.string().default('smtp.gmail.com'),
  MAIL_PORT: Joi.number().port().default(587),
  MAIL_SECURE: Joi.boolean().default(false),
  MAIL_USER: Joi.string().allow('').optional(),
  MAIL_PASS: Joi.string().allow('').optional(),
  MAIL_FROM: Joi.string().default('ARFPME <noreply@arfpme.org.br>'),

  // WhatsApp
  WHATSAPP_API_URL: Joi.string().uri().allow('').optional(),
  WHATSAPP_API_TOKEN: Joi.string().allow('').optional(),
  WHATSAPP_PHONE_NUMBER_ID: Joi.string().allow('').optional(),

  // Payment Gateway - Asaas
  ASAAS_API_KEY: Joi.string().allow('').optional(),
  ASAAS_ENV: Joi.string().valid('sandbox', 'production').default('sandbox'),
  ASAAS_WEBHOOK_SECRET: Joi.string().allow('').optional(),

  // Payment Gateway - Efí
  EFI_CLIENT_ID: Joi.string().allow('').optional(),
  EFI_CLIENT_SECRET: Joi.string().allow('').optional(),
  EFI_ENV: Joi.string().valid('sandbox', 'production').default('sandbox'),
  EFI_WEBHOOK_SECRET: Joi.string().allow('').optional(),

  // File Upload
  MAX_FILE_SIZE_MB: Joi.number().min(1).max(100).default(10),
  ALLOWED_MIME_TYPES: Joi.string().default('application/pdf,image/jpeg,image/png'),
  UPLOAD_DESTINATION: Joi.string().default('uploads'),

  // Backup
  BACKUP_SCHEDULE: Joi.string().default('0 2 * * *'),
  BACKUP_RETENTION_DAYS: Joi.number().min(1).max(365).default(30),
  BACKUP_S3_BUCKET: Joi.string().allow('').optional(),
  AWS_ACCESS_KEY_ID: Joi.string().allow('').optional(),
  AWS_SECRET_ACCESS_KEY: Joi.string().allow('').optional(),

  // Logging
  LOG_LEVEL: Joi.string().valid('error', 'warn', 'info', 'debug', 'verbose').default('debug'),
  LOG_FORMAT: Joi.string().valid('json', 'pretty').default('json'),

  // Feature Flags
  ENABLE_2FA: Joi.boolean().default(true),

  // LGPD
  LGPD_POLICY_VERSION: Joi.string().default('1.0'),
  LGPD_POLICY_URL: Joi.string().uri().default('https://arfpme.org.br/politica-privacidade'),
  LGPD_CONTACT_EMAIL: Joi.string().email().default('dpo@arfpme.org.br'),

  // Development Tools
  PGADMIN_EMAIL: Joi.string().email().default('admin@arfpme.org.br'),
  PGADMIN_PASSWORD: Joi.string().default('admin123'),
});