import { jest } from '@jest/globals';
import { Logger } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { UUID } from '../../../../shared/domain/vo/primitives.vo';
import { ProductOrmEntity } from './product.orm-entity';
import { PostgresProductRepository } from './postgres-product.repository';

const row = (): ProductOrmEntity =>
  ({
    id: '6c73c8ad-f87e-4bb1-9996-753b589cbb72',
    categoryId: 'de125890-f63d-4cd0-9e3a-e2c663f992ae',
    name: 'Wireless Headphones',
    brand: 'Acme',
    description: 'Bluetooth headphones',
    imageUrl: 'https://example.com/headphones.jpg',
    unitPriceCop: '189900',
    stockQuantity: 12,
    isActive: true,
  }) as ProductOrmEntity;

const makeRepository = () =>
  ({ find: jest.fn(), findOne: jest.fn() }) as unknown as Repository<ProductOrmEntity>;

describe('PostgresProductRepository', () => {
  it('queries active products in name order and maps them to domain entities', async () => {
    const repository = makeRepository();
    repository.find = jest.fn().mockResolvedValue([row()]);
    const adapter = new PostgresProductRepository(repository);
    const products = await adapter.findAll();

    expect(repository.find).toHaveBeenCalledWith({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
    expect(products[0].toPrimitives()).toEqual({
      id: '6c73c8ad-f87e-4bb1-9996-753b589cbb72',
      categoryId: 'de125890-f63d-4cd0-9e3a-e2c663f992ae',
      name: 'Wireless Headphones',
      brand: 'Acme',
      description: 'Bluetooth headphones',
      imageUrl: 'https://example.com/headphones.jpg',
      unitPriceCop: 189900,
      stockQuantity: 12,
      isActive: true,
    });
  });

  it.each(['', '   ', null, 'foto.jpg'])('lists every product when one has the image URL %p', async (imageUrl) => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const repository = makeRepository();
    repository.find = jest.fn().mockResolvedValue([{ ...row(), imageUrl }, row()]);
    const products = await new PostgresProductRepository(repository).findAll();

    expect(products.map((product) => product.toPrimitives().imageUrl)).toEqual([null, row().imageUrl]);
    expect(warn).toHaveBeenCalledTimes(imageUrl === 'foto.jpg' ? 1 : 0);
    warn.mockRestore();
  });

  it('queries an active product by UUID', async () => {
    const repository = makeRepository();
    repository.findOne = jest.fn().mockResolvedValue(row());
    const adapter = new PostgresProductRepository(repository);
    const product = await adapter.findById(new UUID(row().id));

    expect(repository.findOne).toHaveBeenCalledWith({ where: { id: row().id, isActive: true } });
    expect(product?.name.value).toBe('Wireless Headphones');
  });

  it('returns null when an active product is not found', async () => {
    const repository = makeRepository();
    repository.findOne = jest.fn().mockResolvedValue(null);
    const adapter = new PostgresProductRepository(repository);
    await expect(adapter.findById(new UUID(row().id))).resolves.toBeNull();
  });

  it('returns an empty list without querying the database when no ids are provided', async () => {
    const repository = makeRepository();
    const adapter = new PostgresProductRepository(repository);
    await expect(adapter.findByIds([])).resolves.toEqual([]);
    expect(repository.find).not.toHaveBeenCalled();
  });

  it('queries multiple active products by UUID', async () => {
    const repository = makeRepository();
    repository.find = jest.fn().mockResolvedValue([row()]);
    const adapter = new PostgresProductRepository(repository);
    const products = await adapter.findByIds([new UUID(row().id)]);

    expect(repository.find).toHaveBeenCalledWith({
      where: { id: expect.anything(), isActive: true },
    });
    expect(products).toHaveLength(1);
  });

  it('rejects a BIGINT price that cannot safely be represented as a number', async () => {
    const repository = makeRepository();
    repository.findOne = jest.fn().mockResolvedValue({ ...row(), unitPriceCop: '9007199254740992' });
    const adapter = new PostgresProductRepository(repository);
    await expect(adapter.findById(new UUID(row().id))).rejects.toThrow(
      'Product 6c73c8ad-f87e-4bb1-9996-753b589cbb72 has an invalid unit price',
    );
  });
});
