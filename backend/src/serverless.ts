import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

let appPromise: Promise<INestApplication> | null = null;

/**
 * Creates and caches the NestJS application for serverless invocations.
 * The cached instance keeps the MongoDB connection warm across requests.
 */
export function getApp(): Promise<INestApplication> {
  if (!appPromise) {
    appPromise = NestFactory.create(AppModule, { logger: ['error', 'warn'] })
      .then(async (app) => {
        configureApp(app);
        await app.init();
        return app;
      })
      .catch((error) => {
        appPromise = null;
        throw error;
      });
  }
  return appPromise;
}
