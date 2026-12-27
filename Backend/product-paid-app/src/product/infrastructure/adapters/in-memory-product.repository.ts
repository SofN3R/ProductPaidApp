import { Injectable } from '@nestjs/common';
import { ProductEntity } from '../../domain/entities/product.entity';
import { MoneyCop, UUID } from '../../../shared/domain/vo/primitives.vo';
import { ImageUrl, ProductBrand, ProductDescription, ProductName, StockQuantity } from '../../domain/vo/product.vo';
import { ProductRepositoryPort } from '../../application/ports/product-repository.port';

@Injectable()
export class InMemoryProductRepository implements ProductRepositoryPort {
  private readonly products = [
    new ProductEntity(new UUID('6c73c8ad-f87e-4bb1-9996-753b589cbb72'), new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'), new ProductName('Wireless Headphones'), new ProductBrand('Acme'), new ProductDescription('Bluetooth over-ear headphones'), new ImageUrl('https://example.com/headphones.jpg'), new MoneyCop(189900), new StockQuantity(12), true),
    new ProductEntity(new UUID('ed0bd49b-15a4-4b1e-9b8f-2708c42f397e'), new UUID('de125890-f63d-4cd0-9e3a-e2c663f992ae'), new ProductName('Portable Speaker'), new ProductBrand('Acme'), new ProductDescription('Compact Bluetooth speaker'), new ImageUrl('https://example.com/speaker.jpg'), new MoneyCop(129900), new StockQuantity(8), true),
  ];

  async findAll() { return this.products; }
  async findById(id: UUID) { return this.products.find((product) => product.id.value === id.value) ?? null; }
}
