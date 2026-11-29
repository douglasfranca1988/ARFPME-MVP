import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';

import { configuration, validationSchema } from './config';
import { PrismaModule } from './shared/prisma/prisma.module';
import { RedisModule } from './shared/redis/redis.module';
import { QueueModule } from './shared/queue/queue.module';
import { StorageModule } from './shared/storage/storage.module';

import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AssociatesModule } from './modules/associates/associates.module';
import { DependentsModule } from './modules/dependents/dependents.module';
import { PlansModule } from './modules/plans/plans.module';
import { BillingsModule } from './modules/billings/billings.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PaymentGatewayModule } from './modules/payment-gateway/payment-gateway.module';
import { ReportsModule } from './modules/reports/reports.module';
import { AuditModule } from './modules/audit/audit.module';
import { LgpdModule } from './modules/lgpd/lgpd.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SchedulerModule } from './modules/scheduler/scheduler.module';
import { ConfigurationModule } from './modules/configuration/configuration.module';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema,
      validationOptions: {
        allowUnknown: true,
        abortEarly: true,
      },
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate limiting
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigModule],
      useFactory: (config: ConfigModule) => ({
        throttlers: [
          {
            ttl: 60000, // 1 minute
            limit: 100, // 100 requests per minute
          },
        ],
      }),
    }),

    // Task scheduling
    ScheduleModule.forRoot(),

    // Shared modules
    PrismaModule,
    RedisModule,
    QueueModule,
    StorageModule,

    // Feature modules
    AuthModule,
    UsersModule,
    AssociatesModule,
    DependentsModule,
    PlansModule,
    BillingsModule,
    PaymentsModule,
    PaymentGatewayModule,
    ReportsModule,
    AuditModule,
    LgpdModule,
    NotificationsModule,
    SchedulerModule,
    ConfigurationModule,
  ],
})
export class AppModule {}