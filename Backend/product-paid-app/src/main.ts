import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { setupApiDocs } from './api-docs';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.use(helmet());
  app.enableCors({
    origin: (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(',').map((origin) => origin.trim()),
  });
  setupApiDocs(app);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
