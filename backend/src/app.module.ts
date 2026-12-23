import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import configuration from './common/config/configuration';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuthenticationModule } from './modules/authentication/authentication.module';
import { CompaniesModule } from './modules/companies/companies.module';
import { HealthModule } from './modules/health/health.module';
import { IngestionModule } from './modules/ingestion/ingestion.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { OccupationsModule } from './modules/occupations/occupations.module';
import { SkillsModule } from './modules/skills/skills.module';
import { SourcesModule } from './modules/sources/sources.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
      load: [configuration],
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('mongoUri'),
        autoIndex: false,
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 5,
        minPoolSize: 0,
        retryAttempts: 1,
        retryDelay: 1000,
      }),
    }),
    HealthModule,
    JobsModule,
    CompaniesModule,
    SkillsModule,
    OccupationsModule,
    AnalyticsModule,
    SourcesModule,
    IngestionModule,
    AuthenticationModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
