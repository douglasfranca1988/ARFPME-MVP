import { registerAs } from '@nestjs/config';

export default () => ({
  // Application
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    apiPrefix: process.env.API_PREFIX || 'api/v1',
    port: parseInt(process.env.BACKEND_PORT || '3000', 10),
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    enableSwagger: process.env.ENABLE_SWAGGER === 'true',
    enableBullBoard: process.env.ENABLE_BULL_BOARD === 'true',
    enableMockGateway: process.env.ENABLE_MOCK_GATEWAY === 'true',
  },

  // Database
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
    username: process.env.POSTGRES_USER || 'arfpme',
    password: process.env.POSTGRES_PASSWORD || 'arfpme123',
    name: process.env.POSTGRES_DB || 'arfpme',
    ssl: process.env.DATABASE_SSL === 'true',
    poolSize: parseInt(process.env.DATABASE_POOL_SIZE || '10', 10),
  },

  // Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    db: parseInt(process.env.REDIS_DB || '0', 10),
    tls: process.env.REDIS_TLS === 'true',
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },

  // MinIO / S3
  storage: {
    endpoint: process.env.MINIO_ENDPOINT || 'localhost:9000',
    accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
    bucket: process.env.MINIO_BUCKET || 'arfpme',
    useSSL: process.env.MINIO_USE_SSL === 'true',
    region: process.env.AWS_REGION || 'us-east-1',
  },

  // Email
  mail: {
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT || '587', 10),
    secure: process.env.MAIL_SECURE === 'true',
    user: process.env.MAIL_USER,
    pass: process.env.MAIL_PASS,
    from: process.env.MAIL_FROM || 'ARFPME <noreply@arfpme.org.br>',
  },

  // WhatsApp
  whatsapp: {
    apiUrl: process.env.WHATSAPP_API_URL,
    apiToken: process.env.WHATSAPP_API_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  },

  // Payment Gateways
  paymentGateways: {
    asaas: {
      apiKey: process.env.ASAAS_API_KEY,
      env: process.env.ASAAS_ENV || 'sandbox',
      webhookSecret: process.env.ASAAS_WEBHOOK_SECRET,
      baseUrl: process.env.ASAAS_ENV === 'production'
        ? 'https://api.asaas.com'
        : 'https://sandbox.asaas.com/api/v3',
    },
    efi: {
      clientId: process.env.EFI_CLIENT_ID,
      clientSecret: process.env.EFI_CLIENT_SECRET,
      env: process.env.EFI_ENV || 'sandbox',
      webhookSecret: process.env.EFI_WEBHOOK_SECRET,
      baseUrl: process.env.EFI_ENV === 'production'
        ? 'https://api.gerencianet.com.br'
        : 'https://api-pix-h.gerencianet.com.br',
    },
    mock: {
      enabled: process.env.ENABLE_MOCK_GATEWAY === 'true',
    },
  },

  // File Upload
  upload: {
    maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10),
    allowedMimeTypes: (process.env.ALLOWED_MIME_TYPES || 'application/pdf,image/jpeg,image/png')
      .split(',')
      .map((t) => t.trim()),
    destination: process.env.UPLOAD_DESTINATION || 'uploads',
  },

  // Backup
  backup: {
    schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *',
    retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30', 10),
    s3Bucket: process.env.BACKUP_S3_BUCKET,
    awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
    awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    awsRegion: process.env.AWS_REGION || 'us-east-1',
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    format: process.env.LOG_FORMAT || 'json',
  },

  // Feature Flags
  features: {
    enable2FA: process.env.ENABLE_2FA !== 'false',
    enableMockGateway: process.env.ENABLE_MOCK_GATEWAY === 'true',
  },

  // LGPD
  lgpd: {
    policyVersion: process.env.LGPD_POLICY_VERSION || '1.0',
    policyUrl: process.env.LGPD_POLICY_URL || 'https://arfpme.org.br/politica-privacidade',
    contactEmail: process.env.LGPD_CONTACT_EMAIL || 'dpo@arfpme.org.br',
  },

  // Association Info
  association: {
    name: 'ARFPME - Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES',
    cnpj: '02.184.559/0001-44',
    foundationDate: '1997-08-14',
    address: {
      cep: '29980-000',
      street: 'Rua Principal',
      number: '100',
      neighborhood: 'Centro',
      city: 'Ecoporanga',
      state: 'ES',
    },
  },
});

// Register individual configs for type-safe injection
export const appConfig = registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  apiPrefix: process.env.API_PREFIX || 'api/v1',
  port: parseInt(process.env.BACKEND_PORT || '3000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  enableSwagger: process.env.ENABLE_SWAGGER === 'true',
  enableBullBoard: process.env.ENABLE_BULL_BOARD === 'true',
  enableMockGateway: process.env.ENABLE_MOCK_GATEWAY === 'true',
}));

export const databaseConfig = registerAs('database', () => ({
  url: process.env.DATABASE_URL,
  host: process.env.POSTGRES_HOST || 'localhost',
  port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
  username: process.env.POSTGRES_USER || 'arfpme',
  password: process.env.POSTGRES_PASSWORD || 'arfpme123',
  name: process.env.POSTGRES_DB || 'arfpme',
  ssl: process.env.DATABASE_SSL === 'true',
  poolSize: parseInt(process.env.DATABASE_POOL_SIZE || '10', 10),
}));

export const redisConfig = registerAs('redis', () => ({
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || undefined,
  db: parseInt(process.env.REDIS_DB || '0', 10),
  tls: process.env.REDIS_TLS === 'true',
}));

export const jwtConfig = registerAs('jwt', () => ({
  secret: process.env.JWT_SECRET,
  expiresIn: process.env.JWT_EXPIRES_IN || '15m',
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}));

export const storageConfig = registerAs('storage', () => ({
  endpoint: process.env.MINIO_ENDPOINT || 'localhost:9000',
  accessKey: process.env.MINIO_ACCESS_KEY || 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY || 'minioadmin123',
  bucket: process.env.MINIO_BUCKET || 'arfpme',
  useSSL: process.env.MINIO_USE_SSL === 'true',
  region: process.env.AWS_REGION || 'us-east-1',
}));

export const mailConfig = registerAs('mail', () => ({
  host: process.env.MAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.MAIL_PORT || '587', 10),
  secure: process.env.MAIL_SECURE === 'true',
  user: process.env.MAIL_USER,
  pass: process.env.MAIL_PASS,
  from: process.env.MAIL_FROM || 'ARFPME <noreply@arfpme.org.br>',
}));

export const whatsappConfig = registerAs('whatsapp', () => ({
  apiUrl: process.env.WHATSAPP_API_URL,
  apiToken: process.env.WHATSAPP_API_TOKEN,
  phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
}));

export const paymentGatewaysConfig = registerAs('paymentGateways', () => ({
  asaas: {
    apiKey: process.env.ASAAS_API_KEY,
    env: process.env.ASAAS_ENV || 'sandbox',
    webhookSecret: process.env.ASAAS_WEBHOOK_SECRET,
    baseUrl: process.env.ASAAS_ENV === 'production'
      ? 'https://api.asaas.com'
      : 'https://sandbox.asaas.com/api/v3',
  },
  efi: {
    clientId: process.env.EFI_CLIENT_ID,
    clientSecret: process.env.EFI_CLIENT_SECRET,
    env: process.env.EFI_ENV || 'sandbox',
    webhookSecret: process.env.EFI_WEBHOOK_SECRET,
    baseUrl: process.env.EFI_ENV === 'production'
      ? 'https://api.gerencianet.com.br'
      : 'https://api-pix-h.gerencianet.com.br',
  },
  mock: {
    enabled: process.env.ENABLE_MOCK_GATEWAY === 'true',
  },
}));

export const uploadConfig = registerAs('upload', () => ({
  maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '10', 10),
  allowedMimeTypes: (process.env.ALLOWED_MIME_TYPES || 'application/pdf,image/jpeg,image/png')
    .split(',')
    .map((t) => t.trim()),
  destination: process.env.UPLOAD_DESTINATION || 'uploads',
}));

export const backupConfig = registerAs('backup', () => ({
  schedule: process.env.BACKUP_SCHEDULE || '0 2 * * *',
  retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30', 10),
  s3Bucket: process.env.BACKUP_S3_BUCKET,
  awsAccessKeyId: process.env.AWS_ACCESS_KEY_ID,
  awsSecretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  awsRegion: process.env.AWS_REGION || 'us-east-1',
}));

export const loggingConfig = registerAs('logging', () => ({
  level: process.env.LOG_LEVEL || 'debug',
  format: process.env.LOG_FORMAT || 'json',
}));

export const featuresConfig = registerAs('features', () => ({
  enable2FA: process.env.ENABLE_2FA !== 'false',
  enableMockGateway: process.env.ENABLE_MOCK_GATEWAY === 'true',
}));

export const lgpdConfig = registerAs('lgpd', () => ({
  policyVersion: process.env.LGPD_POLICY_VERSION || '1.0',
  policyUrl: process.env.LGPD_POLICY_URL || 'https://arfpme.org.br/politica-privacidade',
  contactEmail: process.env.LGPD_CONTACT_EMAIL || 'dpo@arfpme.org.br',
}));

export const associationConfig = registerAs('association', () => ({
  name: 'ARFPME - Associação Recreativa dos Familiares dos Policiais Militares de Ecoporanga-ES',
  cnpj: '02.184.559/0001-44',
  foundationDate: '1997-08-14',
  address: {
    cep: '29980-000',
    street: 'Rua Principal',
    number: '100',
    neighborhood: 'Centro',
    city: 'Ecoporanga',
    state: 'ES',
  },
}));