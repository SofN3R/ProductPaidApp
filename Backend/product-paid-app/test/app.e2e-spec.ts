import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import {
  PRODUCT_REPOSITORY,
  type ProductRepositoryPort,
} from '../src/product/application/ports/product-repository.port';
import { GetProductByIdUseCase } from '../src/product/application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../src/product/application/usecases/get-products.usecase';
import { ProductEntity } from '../src/product/domain/entities/product.entity';
import {
  ImageUrl,
  ProductBrand,
  ProductDescription,
  ProductName,
  StockQuantity,
} from '../src/product/domain/vo/product.vo';
import { ProductController } from '../src/product/infrastructure/adapters/product.controller';
import { MoneyCop, UUID } from '../src/shared/domain/vo/primitives.vo';

const product = new ProductEntity(
  new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
  new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'),
  new ProductName('Wireless Headphones'),
  new ProductBrand('Acme'),
  new ProductDescription('Bluetooth headphones'),
  new ImageUrl('https://example.com/headphones.jpg'),
  new MoneyCop(189900),
  new StockQuantity(12),
  true,
);

// Replaces the PostgreSQL adapter, so these tests need no database.
const repository: ProductRepositoryPort = {
  findAll: async () => [product],
  findById: async (id) => (id.value === product.id.value ? product : null),
  findByIds: async () => [],
};

describe('Products (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        GetProductsUseCase,
        GetProductByIdUseCase,
        { provide: PRODUCT_REPOSITORY, useValue: repository },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  it('GET /products lists the products with their stock', () =>
    request(app.getHttpServer()).get('/products').expect(200).expect([product.toPrimitives()]));

  it('GET /products/:id returns the product', () =>
    request(app.getHttpServer())
      .get(`/products/${product.id.value}`)
      .expect(200)
      .expect(product.toPrimitives()));

  it('GET /products/:id returns 400 when the id is not a UUID', () =>
    request(app.getHttpServer()).get('/products/bad-id').expect(400));

  it('GET /products/:id returns 404 when the product does not exist', () =>
    request(app.getHttpServer()).get('/products/00000000-0000-4000-8000-000000000000').expect(404));
});
