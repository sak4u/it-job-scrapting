import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

export function configureApp(app: INestApplication): void {
  const config = app.get(ConfigService);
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
}
