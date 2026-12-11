import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { DrizzleModule, getDrizzleToken } from "@nestjs/drizzle";
import { drizzleConfig, bullmqConfig } from "./configs/index.js";
import { PaymentFakerModule } from "./infra/payment-faker/index.js";
import { RedisModule } from "./infra/redis/index.js";
import { HealthController } from "./health.controller.js";
import { minutes, ThrottlerModule } from "@nestjs/throttler";
import { ClsModule } from "nestjs-cls";
import { ClsPluginTransactional } from "@nestjs-cls/transactional";
import { TransactionalAdapterDrizzleOrm } from "@nestjs-cls/transactional-adapter-drizzle-orm";
import { ScheduleModule } from "@nestjs/schedule";
import { StorageModule } from "./infra/storage/index.js";
import {
  AccountsModule,
  AuthModule,
  ChatsModule,
  DictionariesModule,
  ExecutorsModule,
  FilesModule,
  JobPostsModule,
  MatchingModule,
  NotificationsModule,
  PaymentsModule,
  PortfolioModule,
  ProfilesModule,
  ProposalsModule,
  RealtimeModule,
  ReviewsModule,
  StatisticsModule,
  UsersModule,
} from "./modules/index.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: drizzleConfig,
    }),
    RedisModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: bullmqConfig,
    }),
    PaymentFakerModule,
    ClsModule.forRoot({
      global: true,
      plugins: [
        new ClsPluginTransactional({
          adapter: new TransactionalAdapterDrizzleOrm({
            drizzleInstanceToken: getDrizzleToken(),
          }),
          enableTransactionProxy: true,
        }),
      ],
    }),
    ThrottlerModule.forRoot([{ limit: 100, ttl: minutes(1) }]),
    ScheduleModule.forRoot(),
    StorageModule,
    // INNER MODULES
    AuthModule,
    UsersModule,
    ProfilesModule,
    AccountsModule,
    ChatsModule,
    DictionariesModule,
    ExecutorsModule,
    FilesModule,
    JobPostsModule,
    MatchingModule,
    NotificationsModule,
    PaymentsModule,
    PortfolioModule,
    ProposalsModule,
    RealtimeModule,
    ReviewsModule,
    StatisticsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
