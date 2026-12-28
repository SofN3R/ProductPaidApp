import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ProductRepositoryPort } from '../../../application/ports/product-repository.port';
import { ProductEntity } from '../../../domain/entities/product.entity';
import { ImageUrl, ProductBrand, ProductDescription, ProductName, StockQuantity } from '../../../domain/vo/product.vo';
import { MoneyCop, UUID } from '../../../../shared/domain/vo/primitives.vo';
import { ProductOrmEntity } from './product.orm-entity';

@Injectable()
export class PostgresProductRepository implements ProductRepositoryPort {
  constructor(
    @InjectRepository(ProductOrmEntity)
    private readonly repository: Repository<ProductOrmEntity>,
  ) {}

  async findAll(): Promise<ProductEntity[]> {
    const rows = await this.repository.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
    return rows.map((row) => this.toDomain(row));
  }

  async findById(id: UUID): Promise<ProductEntity | null> {
    const row = await this.repository.findOne({
      where: { id: id.value, isActive: true },
    });
    return row ? this.toDomain(row) : null;
  }

  async findByIds(ids: UUID[]): Promise<ProductEntity[]> {
    if (ids.length === 0) return [];
    const rows = await this.repository.find({
      where: { id: In(ids.map((id) => id.value)), isActive: true },
    });
    return rows.map((row) => this.toDomain(row));
  }
  private toDomain(row: ProductOrmEntity): ProductEntity {
    const unitPriceCop = Number(row.unitPriceCop);
    if (!Number.isSafeInteger(unitPriceCop)) {
      throw new Error(`Product ${row.id} has an invalid unit price`);
    }

    return new ProductEntity(
      new UUID(row.id),
      new UUID(row.categoryId),
      new ProductName(row.name),
      new ProductBrand(row.brand),
      new ProductDescription(row.description),
      new ImageUrl(row.imageUrl),
      new MoneyCop(unitPriceCop),
      new StockQuantity(row.stockQuantity),
      row.isActive,
    );
  }
}
