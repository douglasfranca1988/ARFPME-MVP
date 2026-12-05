import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AssociatesModule } from './modules/associates/associates.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { DependentsModule } from './modules/dependents/dependents.module';
import { PlansModule } from './modules/plans/plans.module';
import { PrivacyModule } from './modules/privacy/privacy.module';
import { ReportsModule } from './modules/reports/reports.module';
import { UsersModule } from './modules/users/users.module';
import { PrismaModule } from './shared/prisma/prisma.module';
import { QueueModule } from './shared/queue/queue.module';
import { RedisModule } from './shared/redis/redis.module';
import { StorageModule } from './shared/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
      load: [
        () => {
          const redisUrl = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');

          return {
            jwt: {
              secret: process.env.JWT_SECRET ?? 'development-jwt-secret-change-me',
              refreshSecret:
                process.env.JWT_REFRESH_SECRET ?? 'development-refresh-secret-change-me',
              expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
              refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
            },
            redis: {
              host: redisUrl.hostname,
              port: Number(redisUrl.port || 6379),
              password: redisUrl.password || undefined,
              db: Number(redisUrl.pathname.slice(1) || 0),
              tls: redisUrl.protocol === 'rediss:',
            },
          };
        },
      ],
    }),
    PrismaModule,
    QueueModule,
    RedisModule,
    StorageModule,
    AuthModule,
    BillingModule,
    AssociatesModule,
    DependentsModule,
    PlansModule,
    ReportsModule,
    PrivacyModule,
    UsersModule,
  ],
})
export class AppModule {}