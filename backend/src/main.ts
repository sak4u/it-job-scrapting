import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn', 'debug'] });
  const config = app.get(ConfigService);
  const port = Number(config.get('port')) || 3000;

  configureApp(app);

  await app.listen(port, '0.0.0.0');
  // eslint-disable-next-line no-console
  console.log(`JMIT backend listening on http://localhost:${port}/api (Swagger: /api/docs)`);
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Fatal bootstrap error', error);
  process.exit(1);
});
