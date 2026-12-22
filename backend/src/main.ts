import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn', 'debug'] });
  const config = app.get(ConfigService);
  const port = Number(config.get('port')) || 3000;
  const corsOrigins = config.get<string[]>('corsOrigins') || ['http://localhost:5173'];

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: corsOrigins.includes('*') ? true : corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('JMIT API - Job Market Intelligence Tunisia')
    .setDescription(
      'REST API for Tunisian IT job-market intelligence. Analytics are computed from deduplicated advertisements; missing salary data is never treated as zero.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addApiKey({ type: 'apiKey', name: 'x-api-key', in: 'header', description: 'Ingestion API key' }, 'x-api-key')
    .addTag('Health')
    .addTag('Jobs')
    .addTag('Analytics')
    .addTag('Companies')
    .addTag('Skills')
    .addTag('Occupations')
    .addTag('Sources')
    .addTag('Ingestion')
    .addTag('Authentication')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
    customSiteTitle: 'JMIT API Docs',
  });

  await app.listen(port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`JMIT backend listening on http://localhost:${port}/api (Swagger: /api/docs)`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error', error);
  process.exit(1);
});
