import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

/** Swagger UI at /docs and the OpenAPI document at /docs-json. */
export function setupApiDocs(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Product Paid App API')
    .setDescription(
      'Catalog, orders and card payments. Amounts are integers in Colombian pesos (COP). ' +
        'Card numbers never reach this API: the browser encrypts and tokenizes the card with the payment provider.',
    )
    .setVersion('1.0')
    // In production the CDN publishes the API under /api.
    .addServer(process.env.NODE_ENV === 'production' ? '/api' : '/')
    .build();
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
}
