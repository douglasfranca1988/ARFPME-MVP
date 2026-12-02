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

@Module({
  imports: [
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

    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 100,
        },
      ],
    }),

    ScheduleModule.forRoot(),

    // Shared modules
    PrismaModule,
    RedisModule,
    QueueModule,
    StorageModule,

    // Feature modules (Fase 1 - estabilizados)
    AuthModule,
    UsersModule,
    AssociatesModule,
    DependentsModule,
    PlansModule,
  ],
})
export class AppModule {}