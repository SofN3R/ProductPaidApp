import { jest } from '@jest/globals';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InvalidProductIdError, ProductNotFoundError, ProductRepositoryError } from '../../application/errors/product.errors';
import { GetProductByIdUseCase } from '../../application/usecases/get-product-by-id.usecase';
import { GetProductsUseCase } from '../../application/usecases/get-products.usecase';
import { ProductEntity } from '../../domain/entities/product.entity';
import { ProductController } from './product.controller';

const product = {
  toPrimitives: () => ({ id: '6c73c8ad-f87e-4bb1-9996-753b589cbb72', name: 'Headphones' }),
} as ProductEntity;

const makeController = () => {
  const getProducts = { execute: jest.fn() } as unknown as jest.Mocked<GetProductsUseCase>;
  const getProductById = { execute: jest.fn() } as unknown as jest.Mocked<GetProductByIdUseCase>;
  return { controller: new ProductController(getProducts, getProductById), getProducts, getProductById };
};

describe('ProductController', () => {
  it('serializes a successful product list', async () => {
    const { controller, getProducts } = makeController();
    getProducts.execute.mockResolvedValue({ ok: true, value: [product] });
    await expect(controller.findAll()).resolves.toEqual([product.toPrimitives()]);
  });

  it('maps a list repository failure to HTTP 500', async () => {
    const { controller, getProducts } = makeController();
    getProducts.execute.mockResolvedValue({ ok: false, error: new ProductRepositoryError() });
    await expect(controller.findAll()).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('serializes a successful product lookup', async () => {
    const { controller, getProductById } = makeController();
    getProductById.execute.mockResolvedValue({ ok: true, value: product });
    await expect(controller.findById('6c73c8ad-f87e-4bb1-9996-753b589cbb72')).resolves.toEqual(
      product.toPrimitives(),
    );
  });

  it('maps an invalid product id to HTTP 400', async () => {
    const { controller, getProductById } = makeController();
    getProductById.execute.mockResolvedValue({ ok: false, error: new InvalidProductIdError() });
    await expect(controller.findById('bad-id')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('maps a missing product to HTTP 404', async () => {
    const { controller, getProductById } = makeController();
    getProductById.execute.mockResolvedValue({
      ok: false,
      error: new ProductNotFoundError('6c73c8ad-f87e-4bb1-9996-753b589cbb72'),
    });
    await expect(controller.findById('6c73c8ad-f87e-4bb1-9996-753b589cbb72')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('maps a repository failure to HTTP 500', async () => {
    const { controller, getProductById } = makeController();
    getProductById.execute.mockResolvedValue({ ok: false, error: new ProductRepositoryError() });
    await expect(controller.findById('6c73c8ad-f87e-4bb1-9996-753b589cbb72')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
